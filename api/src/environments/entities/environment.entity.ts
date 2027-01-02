import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Project } from '../../projects/entities/project.entity';

export enum EnvironmentType {
  DEVELOPMENT = 'DEVELOPMENT',
  STAGING = 'STAGING',
  PRODUCTION = 'PRODUCTION',
}

@Entity('environments')
@Unique(['projectId', 'name'])
export class Environment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: EnvironmentType, default: EnvironmentType.DEVELOPMENT })
  type: EnvironmentType;

  @Column('uuid')
  projectId: string;

  @ManyToOne(() => Project, (project) => project.environments, { onDelete: 'CASCADE' })
  project: Project;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}