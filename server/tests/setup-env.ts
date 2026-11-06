import { testDatabaseUrl } from './test-db';

// Configuration d'environnement des tests, appliquée avant l'import du code serveur
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = testDatabaseUrl();
process.env.REDIS_URL = '';
process.env.APP_URL = 'http://fayeeku.test';
process.env.PAYMENT_MODE = 'simulation';
process.env.ALLOW_TIME_TRAVEL = 'true';
process.env.GEMINI_API_KEY = '';
process.env.JWT_SECRET ??= 'secret-de-test-suffisamment-long-pour-hs256-0123456789';
process.env.APP_ENCRYPTION_KEY ??= Buffer.alloc(32, 7).toString('base64');
process.env.SIMULATOR_WEBHOOK_SECRET ??= 'sim_secret_de_test_0123456789';
