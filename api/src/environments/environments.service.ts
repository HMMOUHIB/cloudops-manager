import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { PageQueryDto } from '../common/dto/page-query.dto';
import { ProjectsService } from '../projects/projects.service';
import { CreateEnvironmentDto } from './dto/create-environment.dto';
import { UpdateEnvironmentDto } from './dto/update-environment.dto';
import { Environment } from './entities/environment.entity';

@Injectable()
export class EnvironmentsService {
  constructor(
    @InjectRepository(Environment)
    private readonly environmentsRepository: Repository<Environment>,
    private readonly projectsService: ProjectsService,
  ) {}

  async create(dto: CreateEnvironmentDto): Promise<Environment> {
    await this.projectsService.findOne(dto.projectId);
    await this.assertNameIsFree(dto.projectId, dto.name);
    return this.environmentsRepository.save(this.environmentsRepository.create(dto));
  }

  async findAll({ page, limit, search }: PageQueryDto) {
    const [items, total] = await this.environmentsRepository.findAndCount({
      where: search ? { name: ILike(`%${search}%`) } : {},
      relations: { project: true },
      order: { name: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<Environment> {
    const environment = await this.environmentsRepository.findOne({
      where: { id },
      relations: { project: true },
    });
    if (!environment) throw new NotFoundException('Environment not found');
    return environment;
  }

  async update(id: string, dto: UpdateEnvironmentDto): Promise<Environment> {
    const environment = await this.findOne(id);
    if (dto.name && dto.name !== environment.name) {
      await this.assertNameIsFree(environment.projectId, dto.name);
    }
    return this.environmentsRepository.save({ ...environment, ...dto });
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.environmentsRepository.delete(id);
  }

  private async assertNameIsFree(projectId: string, name: string) {
    if (await this.environmentsRepository.existsBy({ projectId, name })) {
      throw new ConflictException('Environment name already in use in this project');
    }
  }
}
