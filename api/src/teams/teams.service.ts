import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { PageQueryDto } from '../common/dto/page-query.dto';
import { ProjectsService } from '../projects/projects.service';
import { User } from '../users/entities/user.entity';
import { SaveTeamDto } from './dto/save-team.dto';
import { Team } from './entities/team.entity';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team)
    private readonly teamsRepository: Repository<Team>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly projectsService: ProjectsService,
  ) {}

  async create({ name }: SaveTeamDto): Promise<Team> {
    await this.assertNameIsFree(name);
    const { id } = await this.teamsRepository.save({ name });
    return this.findOne(id);
  }

  async findAll({ page, limit, search }: PageQueryDto) {
    const [items, total] = await this.teamsRepository.findAndCount({
      where: search ? { name: ILike(`%${search}%`) } : {},
      relations: { members: true, projects: true },
      order: { name: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<Team> {
    const team = await this.teamsRepository.findOne({
      where: { id },
      relations: { members: true, projects: true },
    });
    if (!team) throw new NotFoundException('Team not found');
    return team;
  }

  async rename(id: string, { name }: SaveTeamDto): Promise<Team> {
    const team = await this.findOne(id);
    if (name !== team.name) await this.assertNameIsFree(name);
    await this.teamsRepository.update(id, { name });
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.teamsRepository.delete(id);
  }

  async addMember(id: string, userId: string): Promise<Team> {
    const team = await this.findOne(id);
    if (!(await this.usersRepository.existsBy({ id: userId }))) {
      throw new NotFoundException('User not found');
    }
    if (!team.members.some((member) => member.id === userId)) {
      await this.link('members', id).add(userId);
    }
    return this.findOne(id);
  }

  async removeMember(id: string, userId: string): Promise<Team> {
    await this.findOne(id);
    await this.link('members', id).remove(userId);
    return this.findOne(id);
  }

  async assignProject(id: string, projectId: string): Promise<Team> {
    const team = await this.findOne(id);
    await this.projectsService.findOne(projectId);
    if (!team.projects.some((project) => project.id === projectId)) {
      await this.link('projects', id).add(projectId);
    }
    return this.findOne(id);
  }

  async unassignProject(id: string, projectId: string): Promise<Team> {
    await this.findOne(id);
    await this.link('projects', id).remove(projectId);
    return this.findOne(id);
  }

  // Writes one row of the join table: two changes at the same time cannot erase each other.
  private link(relation: 'members' | 'projects', id: string) {
    return this.teamsRepository.createQueryBuilder().relation(Team, relation).of(id);
  }

  private async assertNameIsFree(name: string) {
    if (await this.teamsRepository.existsBy({ name })) {
      throw new ConflictException('Team name already in use');
    }
  }
}
