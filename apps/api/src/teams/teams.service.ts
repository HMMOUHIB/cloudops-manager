import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AccessService } from '../common/access.service.js';
import { orderBy, skipTake, toPage } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AddMemberDto, CreateTeamDto, ListTeamsQueryDto, UpdateMemberDto, UpdateTeamDto } from './dto/team.dto.js';

const counts = { _count: { select: { memberships: true, projects: true } } } as const;
const detailInclude = {
  ...counts,
  memberships: {
    orderBy: { joinedAt: 'asc' },
    include: { user: { select: { id: true, name: true, email: true, role: true } } },
  },
} satisfies Prisma.TeamInclude;

@Injectable()
export class TeamsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  async list(user: AuthUser, q: ListTeamsQueryDto) {
    const where: Prisma.TeamWhereInput = {
      AND: [
        this.access.teamWhere(user),
        q.search ? { name: { contains: q.search, mode: 'insensitive' } } : {},
      ],
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.team.findMany({
        where,
        include: counts,
        orderBy: orderBy(q, ['name', 'createdAt'], 'name'),
        ...skipTake(q),
      }),
      this.prisma.team.count({ where }),
    ]);
    return toPage(items, total, q);
  }

  async get(user: AuthUser, id: string) {
    const team = await this.prisma.team.findFirst({
      where: { id, ...this.access.teamWhere(user) },
      include: detailInclude,
    });
    if (!team) throw new NotFoundException('Team not found');
    return team;
  }

  create(dto: CreateTeamDto) {
    return this.prisma.team.create({ data: dto, include: counts });
  }

  async update(id: string, dto: UpdateTeamDto) {
    await this.exists(id);
    return this.prisma.team.update({ where: { id }, data: dto, include: counts });
  }

  async remove(id: string) {
    await this.exists(id);
    await this.prisma.team.delete({ where: { id } });
  }

  async addMember(teamId: string, dto: AddMemberDto) {
    await this.exists(teamId);
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new NotFoundException('User not found');
    const already = await this.prisma.teamMembership.findUnique({
      where: { teamId_userId: { teamId, userId: dto.userId } },
    });
    if (already) throw new ConflictException('User is already a member of this team');
    return this.prisma.teamMembership.create({
      data: { teamId, userId: dto.userId, role: dto.role },
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
    });
  }

  async updateMember(teamId: string, userId: string, dto: UpdateMemberDto) {
    await this.membership(teamId, userId);
    return this.prisma.teamMembership.update({
      where: { teamId_userId: { teamId, userId } },
      data: { role: dto.role },
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
    });
  }

  async removeMember(teamId: string, userId: string) {
    await this.membership(teamId, userId);
    await this.prisma.teamMembership.delete({ where: { teamId_userId: { teamId, userId } } });
  }

  private async exists(id: string) {
    if (!(await this.prisma.team.findUnique({ where: { id }, select: { id: true } }))) {
      throw new NotFoundException('Team not found');
    }
  }

  private async membership(teamId: string, userId: string) {
    const m = await this.prisma.teamMembership.findUnique({ where: { teamId_userId: { teamId, userId } } });
    if (!m) throw new NotFoundException('Membership not found');
  }
}
