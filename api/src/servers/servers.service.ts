import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { EnvironmentsService } from '../environments/environments.service';
import { CreateServerDto } from './dto/create-server.dto';
import { ServerQueryDto } from './dto/server-query.dto';
import { UpdateServerDto } from './dto/update-server.dto';
import { Server } from './entities/server.entity';

@Injectable()
export class ServersService {
  constructor(
    @InjectRepository(Server)
    private readonly serversRepository: Repository<Server>,
    private readonly environmentsService: EnvironmentsService,
  ) {}

  async create(dto: CreateServerDto): Promise<Server> {
    await this.environmentsService.findOne(dto.environmentId);
    await this.assertIsFree({ name: dto.name }, 'Server name already in use');
    await this.assertIsFree({ ipAddress: dto.ipAddress }, 'IP address already in use');
    return this.serversRepository.save(this.serversRepository.create(dto));
  }

  async findAll({ page, limit, search, status, provider, environmentId }: ServerQueryDto) {
    const where: FindOptionsWhere<Server> = {};
    if (search) where.name = ILike(`%${search}%`);
    if (status) where.status = status;
    if (provider) where.provider = provider;
    if (environmentId) where.environmentId = environmentId;

    const [items, total] = await this.serversRepository.findAndCount({
      where,
      relations: { environment: { project: true } },
      order: { name: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<Server> {
    const server = await this.serversRepository.findOne({
      where: { id },
      relations: { environment: { project: true } },
    });
    if (!server) throw new NotFoundException('Server not found');
    return server;
  }

  async update(id: string, dto: UpdateServerDto): Promise<Server> {
    const server = await this.findOne(id);
    if (dto.environmentId) await this.environmentsService.findOne(dto.environmentId);
    if (dto.name && dto.name !== server.name) {
      await this.assertIsFree({ name: dto.name }, 'Server name already in use');
    }
    if (dto.ipAddress && dto.ipAddress !== server.ipAddress) {
      await this.assertIsFree({ ipAddress: dto.ipAddress }, 'IP address already in use');
    }
    await this.serversRepository.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.serversRepository.delete(id);
  }

  private async assertIsFree(where: FindOptionsWhere<Server>, message: string) {
    if (await this.serversRepository.existsBy(where)) throw new ConflictException(message);
  }
}
