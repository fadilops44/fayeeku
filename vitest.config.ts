import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['server/tests/**/*.test.ts'],
    environment: 'node',
    // Prépare la base de test (création + migrations) avant tous les tests
    globalSetup: ['server/tests/global-setup.ts'],
    setupFiles: ['server/tests/setup-env.ts'],
    // Les tests d'intégration partagent une base : exécution séquentielle
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
