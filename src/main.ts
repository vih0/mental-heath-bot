import { NestFactory } from '@nestjs/core';
import { Telegraf } from 'telegraf';
import { AppModule } from './app.module';
import { TelegramService } from './telegram/telegram.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const telegramService = app.get(TelegramService);

  const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN as string);

  telegramService.setupBotHandlers(bot);

  await bot.launch();
  console.log('Bot Telegram iniciado com sucesso!');

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}
bootstrap();