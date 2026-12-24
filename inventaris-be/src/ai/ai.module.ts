// Assisted-by: Antigravity:gemini-4-argon (2026-12-24)
import { Module } from '@nestjs/common';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';

@Module({
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
