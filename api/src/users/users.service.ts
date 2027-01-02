import { ConflictException, Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { hash } from 'bcryptjs';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { User, UserRole } from './entities/user.entity';

@Injectable()
export class UsersService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly config: ConfigService,
  ) {}

  // Only an admin can create users, so an empty database gets its first admin from .env.
  async onApplicationBootstrap() {
    const email = this.config.get<string>('ADMIN_EMAIL');
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password || (await this.usersRepository.count()) > 0) return;
    await this.create({ email, password, role: UserRole.ADMIN });
  }

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.usersRepository.findOneBy({ email: dto.email });
    if (existing) {
      throw new ConflictException('Email already in use');
    }

    const hashedPassword = await hash(dto.password, 10);
    const user = this.usersRepository.create({ ...dto, password: hashedPassword });
    const saved = await this.usersRepository.save(user);

    return this.usersRepository.findOneByOrFail({ id: saved.id });
  }

  findAll(): Promise<User[]> {
    return this.usersRepository.find();
  }

  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email },
      select: { id: true, email: true, password: true, role: true, isActive: true },
    });
  }
}
