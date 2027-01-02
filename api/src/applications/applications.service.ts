import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { ServersService } from '../servers/servers.service';
import { ApplicationQueryDto } from './dto/application-query.dto';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { Application } from './entities/application.entity';

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application)
    private readonly applicationsRepository: Repository<Application>,
    private readonly serversService: ServersService,
  ) {}

  async create(dto: CreateApplicationDto): Promise<Application> {
    await this.serversService.findOne(dto.serverId);
    await this.assertNameIsFree(dto.serverId, dto.name);
    return this.applicationsRepository.save(this.applicationsRepository.create(dto));
  }

  async findAll({ page, limit, search, status, serverId }: ApplicationQueryDto) {
    const where: FindOptionsWhere<Application> = {};
    if (search) where.name = ILike(`%${search}%`);
    if (status) where.status = status;
    if (serverId) where.serverId = serverId;

    const [items, total] = await this.applicationsRepository.findAndCount({
      where,
      relations: { server: { environment: true } },
      order: { name: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<Application> {
    const application = await this.applicationsRepository.findOne({
      where: { id },
      relations: { server: { environment: true } },
    });
    if (!application) throw new NotFoundException('Application not found');
    return application;
  }

  async update(id: string, dto: UpdateApplicationDto): Promise<Application> {
    const application = await this.findOne(id);
    if (dto.name && dto.name !== application.name) {
      await this.assertNameIsFree(application.serverId, dto.name);
    }
    await this.applicationsRepository.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.applicationsRepository.delete(id);
  }

  private async assertNameIsFree(serverId: string, name: string) {
    if (await this.applicationsRepository.existsBy({ serverId, name })) {
      throw new ConflictException('Application already installed on this server');
    }
  }
}
