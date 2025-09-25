import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Conversation } from './entities/conversation.entity';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get('DATABASE_URL'),
        entities: [Conversation],
        synchronize: true, // Apenas dev; use migrations em prod
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([Conversation]),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
