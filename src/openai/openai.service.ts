import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class OpenaiService {
  private readonly openai: OpenAI;
  private readonly logger = new Logger(OpenaiService.name);

  constructor(private configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get<string>('OPENAI_API_KEY'),
    });
  }

  private async createChatCompletionWithRetry(args: {
    model: string;
    messages: ChatCompletionMessageParam[];
    maxRetries?: number;
  }) {
    const { model, messages } = args;
    const maxRetries = args.maxRetries ?? 2;
    let attempt = 0;

    while (true) {
      try {
        return await this.openai.chat.completions.create({ model, messages });
      } catch (err: any) {
        const status = err?.status ?? err?.response?.status;
        const isRateLimited = status === 429;
        const isServerError = status >= 500 && status < 600;
        if ((isRateLimited || isServerError) && attempt < maxRetries) {
          const delayMs = 400 * Math.pow(2, attempt);
          await new Promise((res) => setTimeout(res, delayMs));
          attempt++;
          continue;
        }
        throw err;
      }
    }
  }

  async generateBotResponse(
    userId: number,
    userMessage: string,
    conversationHistory: ChatCompletionMessageParam[],
  ): Promise<string> {
    try {
      const messages: ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content:
            'Você é um assistente amigável e empático que pergunta sobre o bem-estar mental do usuário. Faça perguntas abertas sobre emoções, estresse e humor. Mantenha conversas curtas e positivas. Após 5 mensagens, prepare para um resumo.',
        },
        ...(conversationHistory || []),
        { role: 'user', content: userMessage },
      ];

      const completion = await this.createChatCompletionWithRetry({
        model: 'gpt-4o-mini',
        messages,
      });

      return (
        completion.choices[0]?.message?.content ??
        'Desculpe, não consegui gerar uma resposta agora.'
      );
    } catch (error: any) {
      const status = error?.status ?? error?.response?.status;
      if (status === 429) {
        this.logger.error(
          `Erro ao gerar resposta para usuário ${userId}`,
          error?.message || error,
        );
        return 'Estou recebendo muitas solicitações agora e atingi o limite temporário. Tente novamente em instantes.';
      }
      this.logger.error(
        `Erro ao gerar resposta para usuário ${userId}`,
        error?.stack || error,
      );
      return 'Ocorreu um erro ao processar sua mensagem.';
    }
  }

  async generateMentalHealthSummary(
    conversationHistory: ChatCompletionMessageParam[],
  ): Promise<string> {
    try {
      const messages: ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content:
            'Analise o histórico de conversa e forneça um resumo breve e não-diagnóstico da saúde mental do usuário. Foque em emoções, estresse e sugestões positivas. Inclua disclaimer: "Isso não é aconselhamento profissional."',
        },
        ...(conversationHistory || []),
      ];

      const completion = await this.createChatCompletionWithRetry({
        model: 'gpt-4o-mini',
        messages,
      });

      const summary =
        completion.choices[0]?.message?.content ??
        'Resumo não pôde ser gerado.';

      const userId =
        (
          conversationHistory as Array<
            ChatCompletionMessageParam & { userId?: number }
          >
        ).find((msg) => (msg as any).userId)?.userId || 'desconhecido';
      this.logger.log(
        `Resumo de Saúde Mental para usuário ${userId}: ${summary}`,
      );

      return summary;
    } catch (error: any) {
      const status = error?.status ?? error?.response?.status;
      if (status === 429) {
        this.logger.error(
          'Erro ao gerar resumo de saúde mental (limite atingido)',
          error?.message || error,
        );
        return 'Não consegui gerar o resumo agora por limite de uso temporário. Tente novamente em alguns instantes.';
      }
      this.logger.error(
        'Erro ao gerar resumo de saúde mental',
        error?.stack || error,
      );
      return 'Não foi possível gerar o resumo no momento.';
    }
  }
}
