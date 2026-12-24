// Assisted-by: Antigravity:gemini-4-argon (2026-12-24)
import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';

const SKIP_THROTTLE_KEY = 'skipThrottle';
export const SkipThrottle = () => SetMetadata(SKIP_THROTTLE_KEY, true);

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_THROTTLE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) {
      return true;
    }

    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${ip}:${req.method}:${req.path}`;
    const now = Date.now();

    const record = this.hits.get(key);
    if (!record || now >= record.resetAt) {
      this.hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
      return true;
    }

    if (record.count >= MAX_REQUESTS) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((record.resetAt - now) / 1000),
      );
      res.setHeader('Retry-After', String(retryAfterSec));
      throw new HttpException(
        'Too Many Requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    record.count += 1;
    return true;
  }
}
