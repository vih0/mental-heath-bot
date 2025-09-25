import { Injectable, Logger } from '@nestjs/common';
import { Context } from 'telegraf';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../database/entities/conversation.entity';
import { OpenaiService } from '../openai/openai.service';
import { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);
  private readonly MAX_MESSAGES = 5;

  constructor(
    @InjectRepository(Conversation)
    private conversationRepo: Repository<Conversation>,
    private openaiService: OpenaiService,
  ) {}

  async getOrCreateConversation(userId: number): Promise<Conversation> {
    let conv = await this.conversationRepo.findOne({ where: { userId } });

    if (!conv) {
      conv = this.conversationRepo.create({
        userId,
        messages: [],
        messageCount: 0,
      });

      await this.conversationRepo.save(conv);

      const initialMsg =
        'Olá! Como você está se sentindo hoje? Conte-me sobre seu dia.';
      conv.messages.push({ role: 'assistant', content: initialMsg });
      await this.conversationRepo.save(conv);
      return conv;
    }

    return conv;
  }

  async handleMessage(ctx: Context): Promise<void> {
    try {
      if (!ctx.from) {
        await ctx.reply('Não consegui identificar o usuário.');
        return;
      }

      const userId = ctx.from.id;
      const message = ctx.message;

      if (!message || !('text' in message)) {
        await ctx.reply('Desculpe, envie uma mensagem de texto.');
        return;
      }

      const userMessage = message.text;
      const conv = await this.getOrCreateConversation(userId);

      conv.messages.push({
        role: 'user',
        content: userMessage,
      });
      conv.messageCount++;
      await this.conversationRepo.save(conv);

      const history: ChatCompletionMessageParam[] = (conv.messages || [])
        .slice(-10)
        .map((m: any) => ({ role: m.role, content: m.content }));

      const botResponse = await this.openaiService.generateBotResponse(
        userId,
        userMessage,
        history,
      );

      conv.messages.push({
        role: 'assistant',
        content: botResponse,
      });
      await this.conversationRepo.save(conv);

      await ctx.reply(botResponse);

      if (conv.messageCount >= this.MAX_MESSAGES) {
        const summaryHistory: ChatCompletionMessageParam[] = (conv.messages || [])
          .map((m: any) => ({ role: m.role, content: m.content }));
        const summary = await this.openaiService.generateMentalHealthSummary(
          summaryHistory,
        );

        await ctx.reply(
          `Resumo da sua saúde mental: ${summary}\n\nQuer começar uma nova conversa? Digite /start.\n\n*Disclaimer: Isso não substitui ajuda profissional.*`,
        );

        this.logger.log(
          `Resumo enviado e logado para usuário ${userId}: ${summary}`,
        );

        conv.summary = summary;
        conv.messageCount = 0;
        conv.messages = [];
        await this.conversationRepo.save(conv);
      }
    } catch (error) {
      this.logger.error(
        'Erro ao processar mensagem do usuário',
        error.stack || error,
      );
      await ctx.reply(
        'Ocorreu um erro ao processar sua mensagem. Tente novamente.',
      );
    }
  }

  async handleStart(ctx: Context): Promise<void> {
    try {
      if (!ctx.from) {
        await ctx.reply('Não consegui identificar o usuário.');
        return;
      }

      const userId = ctx.from.id;
      await this.conversationRepo.delete({ userId });
      await ctx.reply('Conversa reiniciada! Como você está se sentindo?');
      await this.getOrCreateConversation(userId);
    } catch (error) {
      this.logger.error('Erro ao reiniciar conversa', error.stack || error);
      await ctx.reply(
        'Não foi possível reiniciar a conversa. Tente novamente.',
      );
    }
  }

  setupBotHandlers(bot: any): void {
    bot.start(this.handleStart.bind(this));
    bot.on('text', this.handleMessage.bind(this));
    bot.command('help', (ctx) =>
      ctx.reply(
        'Eu sou um bot para conversar sobre bem-estar. Digite algo para começar!',
      ),
    );
  }
}
