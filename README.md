# Fayeeku

Plateforme d'encaissements récurrents pour les entreprises sénégalaises (écoles, centres de formation, salles de
sport, associations) : elle planifie les échéances, envoie à chaque membre un lien de paiement **Wave** ou
**Orange Money**, prépare les relances WhatsApp et suit le recouvrement.

Projet de mémoire — Licence professionnelle Génie logiciel, École 221 (2026).

## Démarrage rapide

```bash
npm install
cp .env.example .env            # puis remplacer les valeurs « à_générer » (voir le guide)
docker compose up -d db redis
npx prisma migrate deploy
npm run db:seed                 # données de démonstration fictives
npm run dev                     # http://127.0.0.1:3010
```

Détails, comptes de démonstration et dépannage : **[guide d'installation](docs/guide-installation.md)**.

## Fonctionnement

1. Le marchand crée un plan (montant, fréquence) et y inscrit ses membres ; chacun reçoit un lien personnel.
2. Chaque heure, le système crée les échéances à venir et prépare les rappels (J-2, J-1, jour J, puis 3 relances).
3. Le membre ouvre son lien, choisit Wave ou Orange Money et valide le paiement dans son application.
4. L'opérateur notifie Fayeeku (notification signée) : l'échéance est payée, le marchand est prévenu.
5. Sans paiement après les relances, l'inscription est suspendue ; un paiement tardif la réactive.
6. Le marchand peut aussi enregistrer un paiement **en espèces** reçu au guichet, total ou partiel.
7. Chaque paiement donne un **reçu PDF** dont le QR code ouvre une page de vérification (reçu authentique ou introuvable).
8. Un plan peut autoriser le **paiement en plusieurs fois** (frais de scolarité, par exemple) : les relances portent sur le reste.
9. Un encaissement en espèces saisi par erreur peut être **annulé avec un motif** : rien n'est effacé, le reçu affiche « annulé ».

Fayeeku ne débite jamais un client sans son accord (l'API Wave l'impose) et ne détient jamais les fonds :
ils arrivent directement sur le compte Wave du marchand.

## Documentation

| Document | Contenu |
|---|---|
| [Exigences](docs/exigences.md) | Acteurs, exigences fonctionnelles et non fonctionnelles, périmètre |
| [Dossier technique](docs/dossier-technique.md) | Architecture, choix justifiés, modèle de données, sécurité, limites |
| [Diagrammes UML](docs/uml/export/) | Contexte, cas d'utilisation, classes, séquences, états, architecture, déploiement |
| [Plan de tests](docs/plan-de-tests.md) | Cas de test, résultats, traçabilité, anomalies |
| [Preuves datées](docs/preuves/2026-11-06/) | Résultats des tests, captures, performance, restauration |
| [Déploiement](docs/deploiement.md) | Réalisé vs cible, CI/CD, mise en production, retour arrière |
| [Coûts](docs/couts.md) | Base de chiffrage |
| [Pipeline agentique](docs/pipeline-agentique.md) | Usage d'un agent d'IA dans le développement |
| [Journal d'IA](docs/journal-ia.md) | Usages de l'IA, contrôles, modèle de déclaration |
| [Scénario de démonstration](docs/scenario-demonstration.md) | Déroulé de la soutenance |

## Technologies

React 19 · Vite 6 · Node.js · Express 5 · TypeScript · PostgreSQL 16 · Prisma 6 · Redis 7 · BullMQ ·
Vitest · Docker · GitHub Actions

## État

| Fonction | État |
|---|---|
| Comptes, membres, plans, liens, relances, suspension, tableau de bord, rapports, administration | Opérationnel |
| Paiement Wave | Code complet, **non testé avec un vrai compte marchand** |
| Paiements en démonstration | Simulateur au format Wave (signalé à l'écran) |
| Orange Money | Simulé (API officielle non intégrée) |

Tests : 51 automatisés + parcours complet dans le navigateur (21 vérifications), tous réussis le 6 novembre 2026.
