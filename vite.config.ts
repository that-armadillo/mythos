import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths, so the build works from any folder or subpath.
  base: './',
  server: { port: 3000 },
  preview: { port: 4173 },
});
