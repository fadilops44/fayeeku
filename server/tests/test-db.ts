import 'dotenv/config';

// Les tests utilisent toujours une base dédiée, jamais celle de développement ou de démonstration.
// TEST_DATABASE_URL peut être fourni (CI) ; sinon on dérive l'URL en suffixant le nom de base par « _test ».
export function testDatabaseUrl(): string {
  const explicit = process.env.TEST_DATABASE_URL;
  const url = explicit ?? process.env.DATABASE_URL?.replace(/\/([^/?]+)(\?|$)/, (_m, db, rest) => `/${db}_test${rest}`);
  if (!url) throw new Error('DATABASE_URL ou TEST_DATABASE_URL requis pour les tests');
  const dbName = new URL(url).pathname.slice(1);
  // Garde-fou : les tests vident les tables, ils refusent toute base dont le nom ne finit pas par _test
  if (!dbName.endsWith('_test')) throw new Error(`Refus : la base de test doit se terminer par « _test » (reçu « ${dbName} »)`);
  return url;
}
