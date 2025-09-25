import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TelegramService } from './telegram.service';
import { Conversation } from '../database/entities/conversation.entity';
import { OpeniaModule } from '../openai/openai.module';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Conversation]),
    DatabaseModule, // Importa o DB globalmente se configurado
    OpeniaModule,
  ],
  providers: [TelegramService],
  exports: [TelegramService],
})
export class TelegramModule {}
