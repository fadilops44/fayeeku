# Inventaire des preuves — Fayeeku

Chaque ligne relie un cas de test du plan (`docs/plan-de-tests.md`) au fichier qui en garde la trace, avec la date,
la commande, l'environnement et la version du code. Toutes les données sont **fictives** (jeu de démonstration) ;
aucun secret, aucun numéro réel. Version du code : étiquette Git **`memoire-final`** (commit indiqué par
`git rev-parse memoire-final`) ; les preuves du 6 novembre ont été produites entre les commits `0883ed9` et `1447bf6`.

Pour reproduire : suivre `docs/guide-installation.md`, puis lancer les commandes de la colonne « Commande ».
Environnement détaillé : [`2026-12-20/versions.txt`](2026-12-20/versions.txt).

## 20 décembre 2026 (corrections de prélecture)

| Cas | Fichier | Commande | Environnement |
|---|---|---|---|
| Tous les tests automatisés (66), dont T-21, T-54 à T-65 | [`tests-automatises.txt`](2026-12-20/tests-automatises.txt) | `npm test` | macOS, Node 24.13, PostgreSQL 16.15, base `fayeeku_test` |
| Parcours complet (21 assertions) : T-01, T-03, T-12, T-15, T-19, T-24 à T-26, T-36 | [`e2e/resultats.json`](2026-12-20/e2e/resultats.json) et 9 captures | `E2E_BASE_URL=… node --env-file=.env tests/e2e/parcours.mjs <dossier>` | Serveur de développement sur une base séparée `fayeeku_e2e`, Chrome 159 sans interface |
| T-31 limite de la page publique | [`t31-limite-page-publique.txt`](2026-12-20/t31-limite-page-publique.txt) | serveur redémarré, puis `node --env-file=.env tests/perf/limite-page-publique.mjs <url> <fichier>` | Même poste, compteur vide, une seule adresse |
| T-33 restauration | [`restauration.txt`](2026-12-20/restauration.txt) | `scripts/backup.sh`, `scripts/restore.sh`, `scripts/verifier-restauration.sh` | PostgreSQL 16.15 (Docker) |
| Audit des dépendances (A-17) | [`audit-dependances.txt`](2026-12-20/audit-dependances.txt) | `npm audit --omit=dev` | — |
| Versions (R13) | [`versions.txt`](2026-12-20/versions.txt) | relevé par commandes | — |
| Exécution du pipeline CI (n° 50650306908) | [`ci-github.txt`](2026-12-20/ci-github.txt) | `gh run view 50650306908` | GitHub Actions, Ubuntu |

## 6 novembre 2026

| Cas | Fichier | Commande |
|---|---|---|
| Tests automatisés (51) | [`tests-automatises.txt`](2026-11-06/tests-automatises.txt) | `npm test` |
| Parcours sur l'image de production (21/21) | [`e2e-production/`](2026-11-06/e2e-production/) | `parcours.mjs` contre `docker compose --profile app` |
| T-32 performance | [`performance.txt`](2026-11-06/performance.txt) | `tests/perf/latence.mjs` |
| T-33 restauration (nombres de lignes seulement, remplacée le 20 déc.) | [`restauration.txt`](2026-11-06/restauration.txt) | `scripts/backup.sh`, `scripts/restore.sh` |
| T-35 affichage mobile | [`accueil-mobile-390px.png`](2026-11-06/accueil-mobile-390px.png), [`paiement-mobile-390px.png`](2026-11-06/paiement-mobile-390px.png) | `tests/e2e/capture-mobile.mjs` |
| T-41 à T-49 (espèces, reçus, versements) | [`especes-recus-versements/`](2026-11-06/especes-recus-versements/) | `npm test` + captures |
| T-50 à T-53 (annulation) | [`annulation-encaissements/`](2026-11-06/annulation-encaissements/) | `npm test` + captures |

**Ancien résultat de T-31 (6 nov.) :** « 15/20 requêtes en trop refusées » venait d'un essai lancé juste après la mesure
de performance, dans la même minute : le compteur contenait déjà des requêtes, et le résultat ne permettait pas de
conclure. Il est remplacé par l'essai contrôlé du 20 décembre.
