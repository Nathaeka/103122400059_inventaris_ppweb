// Assisted-by: Antigravity:gemini-4-argon (2026-12-24)
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Memuat .env (DATABASE_URL, JWT_SECRET) sebelum test berjalan
    setupFiles: ['dotenv/config'],
  },
});
