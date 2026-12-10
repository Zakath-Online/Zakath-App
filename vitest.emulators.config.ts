import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/** Integration tests against the Firebase emulators (Auth on 9099, Firestore on 8080). */
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: { include: ['tests/emulator/**/*.test.ts'], environment: 'node', testTimeout: 20000 },
});
