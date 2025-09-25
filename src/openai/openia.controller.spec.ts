import { Test, TestingModule } from '@nestjs/testing';
import { OpeniaController } from './openia.controller';
import { OpenaiService } from './openai.service';

describe('OpeniaController', () => {
  let controller: OpeniaController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OpeniaController],
      providers: [OpenaiService],
    }).compile();

    controller = module.get<OpeniaController>(OpeniaController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
