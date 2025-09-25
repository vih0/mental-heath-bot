import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn()
  id: number;
  @Column({ unique: true })
  userId: number;
  @Column('simple-array', { nullable: true })
  messages: object[];
  @Column({ default: 0 })
  messageCount: number;
  @CreateDateColumn()
  createdAt: Date;
  @Column({ nullable: true })
  summary: string;
}
