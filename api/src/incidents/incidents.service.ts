import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { IncidentQueryDto } from './dto/incident-query.dto';
import { Incident, IncidentStatus } from './entities/incident.entity';

@Injectable()
export class IncidentsService {
  constructor(
    @InjectRepository(Incident)
    private readonly incidentsRepository: Repository<Incident>,
  ) {}

  // One server has at most one active incident: new critical alerts join it.
  async openFor(serverId: string, title: string): Promise<Incident> {
    const active = await this.incidentsRepository.findOneBy({
      serverId,
      status: Not(IncidentStatus.RESOLVED),
    });
    return active ?? this.incidentsRepository.save({ serverId, title });
  }

  async findAll({ page, limit, status }: IncidentQueryDto) {
    const [items, total] = await this.incidentsRepository.findAndCount({
      where: status ? { status } : {},
      relations: { server: true },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<Incident> {
    const incident = await this.incidentsRepository.findOne({
      where: { id },
      relations: { server: true },
    });
    if (!incident) throw new NotFoundException('Incident not found');
    return incident;
  }

  async changeStatus(id: string, status: IncidentStatus): Promise<Incident> {
    const incident = await this.findOne(id);
    if (incident.status === IncidentStatus.RESOLVED) {
      throw new ConflictException('A resolved incident cannot change');
    }
    await this.incidentsRepository.update(id, {
      status,
      resolvedAt: status === IncidentStatus.RESOLVED ? new Date() : null,
    });
    return this.findOne(id);
  }
}
