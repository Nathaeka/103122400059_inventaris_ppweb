// Assisted-by: Antigravity:gemini-4-argon (2026-12-24)
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, { type Express, type Request, type Response } from 'express';
import { AppModule } from '../dist/app.module.js';
import { configureApp } from '../dist/app.setup.js';

let cachedServer: Express | null = null;

async function getServer(): Promise<Express> {
  if (cachedServer) {
    return cachedServer;
  }
  const expressApp = express();
  const app = await NestFactory.create(
    AppModule,
    new ExpressAdapter(expressApp),
  );
  configureApp(app);
  await app.init();
  cachedServer = expressApp;
  return cachedServer;
}

export default async function handler(req: Request, res: Response) {
  const server = await getServer();
  server(req, res);
}
