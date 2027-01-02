import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Project } from '../../projects/entities/project.entity';
import { User } from '../../users/entities/user.entity';

@Entity('teams')
export class Team {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @ManyToMany(() => User, { onDelete: 'CASCADE' })
  @JoinTable({ name: 'team_members' })
  members: User[];

  @ManyToMany(() => Project, { onDelete: 'CASCADE' })
  @JoinTable({ name: 'team_projects' })
  projects: Project[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
