// Assisted-by: Antigravity:gemini-4-argon (2026-12-24)
import { IsEmail, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}
