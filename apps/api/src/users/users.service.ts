import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { orderBy, skipTake, toPage } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  ChangePasswordDto,
  CreateUserDto,
  ListUsersQueryDto,
  UpdateProfileDto,
  UpdateUserDto,
} from './dto/user.dto.js';

export const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS ?? 12);
export const hashPassword = (plain: string) => bcrypt.hash(plain, BCRYPT_ROUNDS);

/** Never select passwordHash / tokenVersion for API output. */
export const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: ListUsersQueryDto) {
    const where: Prisma.UserWhereInput = {
      ...(q.role ? { role: q.role } : {}),
      ...(q.isActive !== undefined ? { isActive: q.isActive } : {}),
      ...(q.search
        ? {
            OR: [
              { name: { contains: q.search, mode: 'insensitive' } },
              { email: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: orderBy(q, ['createdAt', 'name', 'email', 'role'], 'createdAt'),
        ...skipTake(q),
      }),
      this.prisma.user.count({ where }),
    ]);
    return toPage(items, total, q);
  }

  directory() {
    return this.prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, role: true },
      orderBy: { name: 'asc' },
    });
  }

  async get(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: userSelect });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('A user with this email already exists');
    return this.prisma.user.create({
      data: { email: dto.email, name: dto.name, role: dto.role, passwordHash: await hashPassword(dto.password) },
      select: userSelect,
    });
  }

  async update(actor: AuthUser, id: string, dto: UpdateUserDto) {
    const target = await this.prisma.user.findUnique({ where: { id } });
    if (!target) throw new NotFoundException('User not found');
    if (id === actor.id && (dto.role !== undefined || dto.isActive !== undefined)) {
      throw new ForbiddenException('You cannot change your own role or activation status');
    }
    const losesAdmin =
      target.role === 'ADMIN' &&
      target.isActive &&
      (dto.role === 'VIEWER' || dto.role === 'DEVOPS' || dto.isActive === false);
    if (losesAdmin) await this.assertAnotherAdmin(id);
    const sensitive = dto.role !== undefined || dto.isActive !== undefined || dto.password !== undefined;
    return this.prisma.user.update({
      where: { id },
      data: {
        name: dto.name,
        role: dto.role,
        isActive: dto.isActive,
        ...(dto.password ? { passwordHash: await hashPassword(dto.password) } : {}),
        // revoke every token issued before a role / activation / password change
        ...(sensitive ? { tokenVersion: { increment: 1 } } : {}),
      },
      select: userSelect,
    });
  }

  async remove(actor: AuthUser, id: string) {
    if (id === actor.id) throw new ForbiddenException('You cannot delete your own account');
    const target = await this.prisma.user.findUnique({ where: { id } });
    if (!target) throw new NotFoundException('User not found');
    if (target.role === 'ADMIN' && target.isActive) await this.assertAnotherAdmin(id);
    await this.prisma.user.delete({ where: { id } });
  }

  updateProfile(user: AuthUser, dto: UpdateProfileDto) {
    return this.prisma.user.update({ where: { id: user.id }, data: { name: dto.name }, select: userSelect });
  }

  async changePassword(user: AuthUser, dto: ChangePasswordDto) {
    const row = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    if (!(await bcrypt.compare(dto.currentPassword, row.passwordHash))) {
      throw new BadRequestException('Current password is incorrect');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(dto.newPassword), tokenVersion: { increment: 1 } },
    });
  }

  private async assertAnotherAdmin(excludeId: string) {
    const others = await this.prisma.user.count({ where: { role: 'ADMIN', isActive: true, id: { not: excludeId } } });
    if (others === 0) throw new BadRequestException('At least one active administrator must remain');
  }
}
