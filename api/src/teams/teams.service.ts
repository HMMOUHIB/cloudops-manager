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
    const user = await this.usersRepository.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('User not found');
    if (!team.members.some((member) => member.id === userId)) team.members.push(user);
    return this.teamsRepository.save(team);
  }

  async removeMember(id: string, userId: string): Promise<Team> {
    const team = await this.findOne(id);
    team.members = team.members.filter((member) => member.id !== userId);
    return this.teamsRepository.save(team);
  }

  async assignProject(id: string, projectId: string): Promise<Team> {
    const team = await this.findOne(id);
    const project = await this.projectsService.findOne(projectId);
    if (!team.projects.some((item) => item.id === projectId)) team.projects.push(project);
    return this.teamsRepository.save(team);
  }

  async unassignProject(id: string, projectId: string): Promise<Team> {
    const team = await this.findOne(id);
    team.projects = team.projects.filter((item) => item.id !== projectId);
    return this.teamsRepository.save(team);
  }

  private async assertNameIsFree(name: string) {
    if (await this.teamsRepository.existsBy({ name })) {
      throw new ConflictException('Team name already in use');
    }
  }
}
