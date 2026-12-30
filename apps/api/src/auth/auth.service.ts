import { ConflictException, ForbiddenException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import type { AuthUser } from '../common/types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { hashPassword, userSelect } from '../users/users.service.js';
import type { LoginDto, RegisterDto } from './dto/auth.dto.js';
import type { JwtPayload } from './jwt.strategy.js';

// Compared against when the email is unknown so that response time does not reveal which emails exist.
// It must use the same bcrypt cost as real hashes: a cheaper one answers measurably faster and gives the email away.
const DUMMY_HASH = hashPassword('not-a-real-password');

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    const ok = await bcrypt.compare(dto.password, user?.passwordHash ?? (await DUMMY_HASH));
    if (!user || !ok || !user.isActive) {
      this.logger.warn('Failed login attempt');
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issueToken(user);
  }

  async register(dto: RegisterDto) {
    // closed by default in production: an environment that forgets the variable must not accept sign-ups
    const fallback = this.config.get('NODE_ENV') === 'production' ? 'false' : 'true';
    if (this.config.get('ALLOW_REGISTRATION', fallback) !== 'true') {
      throw new ForbiddenException('Public registration is disabled');
    }
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('A user with this email already exists');
    // self-registration can only ever create a VIEWER; elevated roles are granted by an ADMIN
    const user = await this.prisma.user.create({
      data: { email: dto.email, name: dto.name, role: 'VIEWER', passwordHash: await hashPassword(dto.password) },
    });
    return this.issueToken(user);
  }

  /** Stateless JWTs cannot be deleted, so logout bumps tokenVersion: every earlier token stops working. */
  async logout(user: AuthUser) {
    await this.prisma.user.update({ where: { id: user.id }, data: { tokenVersion: { increment: 1 } } });
  }

  profile(user: AuthUser) {
    return this.prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: userSelect });
  }

  private async issueToken(user: { id: string; email: string; role: JwtPayload['role']; tokenVersion: number }) {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role, tv: user.tokenVersion };
    const accessToken = await this.jwt.signAsync(payload);
    const decoded = this.jwt.decode<{ exp: number; iat: number }>(accessToken);
    const profile = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: userSelect });
    return { accessToken, expiresIn: decoded.exp - decoded.iat, user: profile };
  }
}
