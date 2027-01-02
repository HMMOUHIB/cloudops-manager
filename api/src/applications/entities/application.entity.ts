import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Server } from '../../servers/entities/server.entity';

export enum ApplicationStatus {
  RUNNING = 'RUNNING',
  DEGRADED = 'DEGRADED',
  STOPPED = 'STOPPED',
}

@Entity('applications')
@Unique(['serverId', 'name'])
export class Application {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  version: string;

  @Column({ type: 'enum', enum: ApplicationStatus, default: ApplicationStatus.RUNNING })
  status: ApplicationStatus;

  @Column('uuid')
  serverId: string;

  @ManyToOne(() => Server, { onDelete: 'CASCADE' })
  server: Server;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
