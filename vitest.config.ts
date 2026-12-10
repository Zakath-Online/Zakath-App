import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    // Emulator tests need the Firebase emulators running; see `pnpm test:emulators`.
    exclude: ['tests/emulator/**', 'node_modules/**'],
    environment: 'jsdom',
  },
});
