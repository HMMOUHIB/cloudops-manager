import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Environment } from '../../environments/entities/environment.entity';

export enum CloudProvider {
  AWS = 'AWS',
  AZURE = 'AZURE',
  GCP = 'GCP',
  OVH = 'OVH',
  ON_PREMISE = 'ON_PREMISE',
}

export enum ServerStatus {
  HEALTHY = 'HEALTHY',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL',
  OFFLINE = 'OFFLINE',
  MAINTENANCE = 'MAINTENANCE',
}

@Entity('servers')
export class Server {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ type: 'enum', enum: CloudProvider })
  provider: CloudProvider;

  @Column()
  region: string;

  @Column()
  cpuCores: number;

  @Column()
  ramGb: number;

  @Column()
  storageGb: number;

  @Column({ type: 'inet', unique: true })
  ipAddress: string;

  @Column({ type: 'enum', enum: ServerStatus, default: ServerStatus.HEALTHY })
  status: ServerStatus;

  @Column('uuid')
  environmentId: string;

  @ManyToOne(() => Environment, { onDelete: 'CASCADE' })
  environment: Environment;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
