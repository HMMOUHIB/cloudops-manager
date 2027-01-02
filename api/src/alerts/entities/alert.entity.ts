import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Incident } from '../../incidents/entities/incident.entity';
import { Server } from '../../servers/entities/server.entity';
import { AlertRule } from './alert-rule.entity';

@Entity('alerts')
export class Alert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  message: string;

  @Column('uuid')
  serverId: string;

  @ManyToOne(() => Server, { onDelete: 'CASCADE' })
  server: Server;

  @Column('uuid')
  ruleId: string;

  @ManyToOne(() => AlertRule, { onDelete: 'CASCADE' })
  rule: AlertRule;

  @Column('uuid', { nullable: true })
  incidentId: string | null;

  @ManyToOne(() => Incident, { onDelete: 'SET NULL' })
  incident: Incident | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  resolvedAt: Date | null;
}
