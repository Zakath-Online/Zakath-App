import { defineConfig } from 'drizzle-kit';

// Only generates SQL migrations; wrangler applies them to D1 (see package.json).
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './drizzle',
});
