import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Server } from '../../servers/entities/server.entity';

@Entity('metrics')
@Index(['serverId', 'createdAt'])
export class Metric {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('float')
  cpu: number;

  @Column('float')
  memory: number;

  @Column()
  available: boolean;

  @Column('uuid')
  serverId: string;

  @ManyToOne(() => Server, { onDelete: 'CASCADE' })
  server: Server;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
