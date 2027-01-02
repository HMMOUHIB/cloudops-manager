import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { PageQueryDto } from '../common/dto/page-query.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './entities/project.entity';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectsRepository: Repository<Project>,
  ) {}

  async create(dto: CreateProjectDto): Promise<Project> {
    await this.assertNameIsFree(dto.name);
    return this.projectsRepository.save(this.projectsRepository.create(dto));
  }

  async findAll({ page, limit, search }: PageQueryDto) {
    const [items, total] = await this.projectsRepository.findAndCount({
      where: search ? { name: ILike(`%${search}%`) } : {},
      order: { name: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<Project> {
    const project = await this.projectsRepository.findOneBy({ id });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async update(id: string, dto: UpdateProjectDto): Promise<Project> {
    const project = await this.findOne(id);
    if (dto.name && dto.name !== project.name) await this.assertNameIsFree(dto.name);
    return this.projectsRepository.save({ ...project, ...dto });
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.projectsRepository.delete(id);
  }

  private async assertNameIsFree(name: string) {
    if (await this.projectsRepository.existsBy({ name })) {
      throw new ConflictException('Project name already in use');
    }
  }
}