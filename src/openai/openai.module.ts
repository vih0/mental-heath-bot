import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { OpenaiService } from './openai.service';
import { OpeniaController } from './openia.controller';

@Module({
  imports: [ConfigModule],
  controllers: [OpeniaController],
  providers: [OpenaiService],
  exports: [OpenaiService],
})
export class OpeniaModule {}
