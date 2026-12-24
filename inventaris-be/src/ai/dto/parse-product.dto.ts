// Assisted-by: Antigravity:gemini-4-argon (2026-12-24)
import { IsString, MaxLength, MinLength } from 'class-validator';

export class ParseProductDto {
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  text: string;
}
