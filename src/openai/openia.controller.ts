import { Controller } from '@nestjs/common';
import { OpenaiService } from './openai.service';

@Controller('openia')
export class OpeniaController {
  constructor(private readonly openiaService: OpenaiService) {}
}
