# Dossier technique — Fayeeku

> Pour les chapitres 4 (conception) et 6 (réalisation) du mémoire. Les diagrammes sont dans [`docs/uml/`](uml/)
> (sources Mermaid `.mmd`, exports `export/*.svg` et `export/*.png` ; régénération : `node docs/uml/render.mjs`).

## 1. Solution en une phrase

Fayeeku planifie les échéances de paiement récurrentes d'un marchand, donne à chaque membre un lien de paiement
personnel (Wave, Orange Money), prépare les relances WhatsApp au bon moment et suit le recouvrement — sans jamais
détenir les fonds ni débiter un client sans son accord.

## 2. Choix de conception structurants

| Décision | Raison | Alternative écartée |
|---|---|---|
| **Pas de débit automatique** : échéances + rappels + lien de paiement | L'API Wave Checkout impose la validation du client à chaque paiement (session de 30 min) | Prélèvement automatique : impossible avec les API publiques consultées |
| **Lien permanent par membre** (`/pay/<jeton>`), session Wave créée au clic | Une session Wave expire en 30 min ; un lien envoyé J-2 doit rester valable | Envoyer directement l'URL Wave : expirée quand le membre l'ouvre |
| **L'argent va sur le compte Wave du marchand** (clé d'API par marchand) | Fayeeku ne détient pas de fonds : pas d'agrément d'établissement de paiement nécessaire | Fayeeku agrégateur : contraintes réglementaires (BCEAO) et reversements |
| **Relances par liens wa.me** envoyés d'un clic par le marchand | Fonctionne immédiatement, sans coût ni validation de modèles de messages | API WhatsApp Business : validation de compte et facturation par message (perspective) |
| **Simulateur au format Wave** (mêmes notifications signées, vraie requête HTTP) | Démontrer et tester toute la chaîne sans compte marchand ; le code de production est identique | Paiement « simulé » côté navigateur (prototype initial) : ne teste rien du serveur |
| **Échéance = unité de suivi** (et non la transaction) | Le marchand suit « qui a payé quoi » ; une échéance peut connaître plusieurs tentatives | Liste de transactions seule : ne montre pas les impayés sans tentative |
| **Calendrier calculé depuis une date de référence** (`anchorAt` + nombre de périodes) | Pas de dérive en fin de mois (31 janv. → 28 févr. → 31 mars) | Ajouter un mois à l'échéance précédente : 31 → 28 → 28 → 28… |

## 3. Architecture

Diagrammes : [contexte](uml/export/01-contexte.png), [architecture logicielle](uml/export/07-architecture.png),
[déploiement](uml/export/08-deploiement.png).

- **Interface** (navigateur) : React 19, construite par Vite 6. Pages marchand et admin, pages publiques de
  paiement et de simulation. Un contexte React partage la session (`hooks/useSession.tsx`) et les données du
  marchand (`hooks/useMerchantData.tsx`) ; tous les appels passent par `services/api.ts`.
- **API** (serveur) : Node.js + Express 5, en TypeScript exécuté par `tsx`. Découpage : `routes/` (HTTP),
  `services/` (règles métier), `payments/` (fournisseurs derrière une interface commune), `lib/` (utilitaires
  purs : calendrier, chiffrement), `middlewares/` (authentification, erreurs).
- **Données** : PostgreSQL 16 via l'ORM Prisma 6 ; schéma versionné par migrations (`prisma/migrations`).
- **Tâches planifiées** : BullMQ 6 sur Redis 7 ; le cycle de facturation tourne au début de chaque heure, avec
  3 essais en cas d'échec et une seule exécution à la fois.
- **Déploiement** : une image Docker unique (API + interface construite) + PostgreSQL + Redis, orchestrés par
  Docker Compose.

### Correspondance exigences → composants

Voir la matrice de traçabilité dans [`plan-de-tests.md`](plan-de-tests.md#4-matrice-de-traçabilité).

## 4. Modèle de données

Diagramme : [classes](uml/export/03-classes.png) ; source : [`prisma/schema.prisma`](../prisma/schema.prisma) (commenté).

| Entité | Rôle | Contraintes clés |
|---|---|---|
| Merchant | Entreprise cliente | Clés Wave chiffrées ; statut actif/suspendu |
| User | Compte de connexion (MERCHANT ou ADMIN) | Email unique ; mot de passe haché |
| RefreshToken | Session longue | Seule l'empreinte SHA-256 est stockée |
| Customer | Membre qui paie | Rattaché à un seul marchand |
| Plan | Formule : montant, fréquence, canal | Montant entier en FCFA (pas de centimes) ; option « paiement en plusieurs fois » |
| Subscription | Inscription d'un membre à un plan | `payToken` unique (128 bits aléatoires) ; un membre une seule fois par plan |
| Invoice | Échéance d'une période | **Unique (inscription, date)** : génération idempotente ; `amountPaid` cumule les versements |
| Transaction | Versement (Wave, Orange Money, simulateur ou espèces) | `idempotencyKey` unique ; `providerRef` unique ; `receiptToken` unique (reçu public) ; auteur de la saisie pour les espèces ; état CANCELLED avec date, auteur et motif (espèces annulées) |
| WebhookEvent | Notification reçue | **Clé (fournisseur, id d'événement)** : jamais appliquée deux fois |
| OutboundMessage | Message WhatsApp préparé | Statut « à envoyer » / « envoyé » |
| Notification, AuditLog | Alertes et journal | Journal en ajout seul |

## 5. Règles métier

**Cycle de facturation** ([séquence](uml/export/05-sequence-cycle.png), [états](uml/export/06-etats.png)) — `server/src/services/billing.ts` :

1. Créer les échéances qui tombent dans les 48 h (pour pouvoir envoyer le rappel J-2).
2. Pour chaque échéance non payée d'une inscription active, préparer l'étape de relance due :
   J-2, J-1, J0, J+6 h, J+1, J+2. Après une interruption du service, seule la dernière étape échue est
   envoyée (le membre ne reçoit pas six messages d'un coup).
3. Suspendre l'inscription si l'échéance est impayée à partir de J+3 **et** au moins 24 h après la dernière
   relance. Ainsi, aucun membre n'est suspendu sans avoir été prévenu (anomalie A-05).
4. Un paiement, même tardif, par le même lien règle l'impayé le plus ancien et réactive l'inscription.

**Paiement** ([séquence](uml/export/04-sequence-paiement.png)) — `server/src/services/payments.ts` :
réutilisation de la session ouverte depuis moins de 25 min (double clic), clé d'idempotence par tentative,
application de la notification dans **une seule transaction SQL** (événement, transaction, échéance,
réactivation, reçu, notification, audit) : en cas d'erreur, rien n'est écrit et le fournisseur peut renvoyer.

**Versements, espèces et reçus** ([séquence](uml/export/09-sequence-especes.png)) — `settleInvoice` dans
`server/src/services/payments.ts`, commun aux paiements en ligne et en espèces :

1. La ligne de l'échéance est **verrouillée** (`SELECT … FOR UPDATE`) : deux versements simultanés ne peuvent
   pas lire le même « déjà payé ».
2. `amountPaid` augmente du montant versé ; l'échéance passe à PAID quand il atteint le montant dû, et
   l'inscription suspendue n'est réactivée qu'à ce moment (un versement partiel ne suffit pas).
3. Un surplus (deux sessions payées, par exemple) déclenche une notification « Trop-perçu » à rembourser.
4. Chaque versement réussi reçoit un jeton de reçu aléatoire (128 bits). Le message WhatsApp de reçu contient
   le lien `/recu/<jeton>` et le reste à payer. Le PDF porte un QR code vers cette même page : un reçu
   falsifié n'a pas de jeton valide et la page affiche « reçu introuvable ». Le reste à payer imprimé est celui
   **juste après** le versement, pour que le reçu ne change pas dans le temps.
5. Paiement en plusieurs fois : autorisé plan par plan ; versement minimum 1 000 FCFA, maximum le reste dû.
   Les espèces peuvent toujours être partielles (c'est le marchand qui encaisse), jamais au-delà du reste.
   Les relances portent sur le reste à payer.
6. Annulation d'un encaissement en espèces (`cancelCashPayment`) : même verrou sur l'échéance ; le paiement
   passe à CANCELLED (jamais supprimé) avec date, auteur et motif obligatoire ; `amountPaid` diminue et une
   échéance soldée redevient à payer (le cycle reprend relances et, si besoin, suspension). Le reçu reste
   consultable mais affiche « annulé », et un reçu WhatsApp encore en attente est retiré. Un paiement Wave
   ou Orange Money ne s'annule pas ici : il se rembourse depuis le compte de l'opérateur.
7. Montants encaissés : tableau de bord, rapports et console d'administration additionnent **chaque
   versement réussi à sa date** (partiel ou en espèces compris, annulés exclus) ; les montants en retard et à
   venir sont des restes à payer. La commission prévue (1,5 %) ne porte que sur Wave et Orange Money.

## 6. Choix techniques

| Domaine | Retenu (version) | Alternatives étudiées | Justification |
|---|---|---|---|
| Langage | TypeScript 5.8 (front et back) | JavaScript, PHP, Java | Un seul langage, typage partagé, prototype existant en TypeScript |
| Interface | React 19.2 + Vite 6.4 | Next.js, Vue | Prototype existant en React ; Vite suffit (pas besoin de rendu serveur) |
| Serveur | Express 5.2 | NestJS, Fastify | Simple et répandu ; Express 5 gère les erreurs asynchrones nativement |
| Base de données | PostgreSQL 16 + Prisma 6.19 | MySQL, MongoDB | Transactions ACID et contraintes d'unicité, indispensables pour l'argent et l'idempotence |
| File de tâches | BullMQ 6.7 + Redis 7 | cron système, node-cron | Une seule exécution même avec plusieurs instances, nouvelles tentatives automatiques |
| Validation | Zod 4.6 | Joi, validation manuelle | Messages d'erreur en français, schémas typés |
| Authentification | JWT (jsonwebtoken 9) + cookie httpOnly + bcryptjs 3 | Sessions serveur, OAuth | Jeton court en mémoire + renouvellement protégé du JavaScript |
| Tests | Vitest 5 + Supertest 7 + Chrome DevTools Protocol | Jest, Playwright | Vitest natif TypeScript ; Chrome déjà installé, sans téléchargement de navigateur |
| Conteneurs | Docker, Docker Compose | Installation directe, Kubernetes | Reproductible ; Kubernetes disproportionné pour un prototype |
| IA (facultatif) | Gemini 2.5 Flash via @google/genai 1.42 | — | Héritée du prototype ; déplacée côté serveur |

**Limite technique assumée :** l'interface charge Tailwind CSS depuis son CDN (héritage du prototype AI Studio),
ce que Tailwind déconseille en production. Perspective : compilation de Tailwind au moment de la construction.

## 7. Sécurité

### Mesures

| Risque | Mesure | Où |
|---|---|---|
| Vol de mot de passe en base | bcrypt (coût 12) | `services/auth.ts` |
| Vol de session par script injecté | Jeton d'accès en mémoire (15 min) ; renouvellement en cookie httpOnly, SameSite=Strict, Secure en production | `services/api.ts`, `routes/auth.ts` |
| Vol d'un jeton de renouvellement | Rotation à chaque usage ; réutilisation d'un jeton révoqué → toutes les sessions coupées | `services/auth.ts` |
| Force brute | 10 échecs / 15 min / IP ; 60 req/min sur la page publique | `express-rate-limit` |
| Accès aux données d'un autre marchand | Chaque requête filtrée par l'identifiant marchand du jeton | `middlewares/auth.ts` |
| Fausse notification de paiement | HMAC-SHA256 sur le corps brut, comparaison à temps constant, âge < 5 min, montant et fournisseur vérifiés | `payments/signature.ts`, `services/payments.ts` |
| Double traitement | Identifiant d'événement unique, mises à jour conditionnelles | `WebhookEvent`, `billing.ts` |
| Fuite des clés Wave | AES-256-GCM, clé hors base ; jamais renvoyées à l'interface | `lib/crypto.ts` |
| Secrets dans le code | `.env` ignoré par Git ; configuration validée au démarrage ; aucune clé dans le navigateur | `config/env.ts`, `vite.config.ts` |
| Données saisies malveillantes | Validation Zod de toutes les entrées ; Prisma (requêtes paramétrées) | routes |
| En-têtes HTTP | Helmet : CSP, HSTS, X-Frame-Options… | `app.ts` |
| Données personnelles exposées | Page publique sans téléphone ni email ; IA : agrégats anonymes seulement | `routes/pay.ts`, `routes/insights.ts` |
| Traçabilité | Journal d'audit de toutes les actions sensibles | `services/audit.ts` |

### Risques acceptés et connus

| Risque | Décision |
|---|---|
| `deepmerge-ts` (vulnérabilité « élevée ») dans l'outil en ligne de commande Prisma | Accepté : non atteignable depuis l'application (fichiers de configuration internes, au moment des migrations). Correction = passage à Prisma 7 (version majeure), à planifier. |
| Limiteur de requêtes en mémoire | Suffisant pour une instance ; avec plusieurs instances, le stocker dans Redis. |
| CSP autorisant `'unsafe-inline'` et le CDN Tailwind | Lié au chargement de Tailwind par CDN ; disparaît avec la compilation de Tailwind. |
| Pas de double authentification | Perspective pour les comptes administrateurs. |

## 8. Exploitation

- **Santé :** `GET /api/health` (base comprise) ; contrôle de santé Docker ; `restart: unless-stopped`.
- **Journaux :** sortie standard du conteneur (`docker logs fayeeku_app`) ; journal d'audit métier en base.
- **Sauvegardes :** `scripts/backup.sh` (pg_dump compressé, vérifié, rotation 14 jours) ; restauration
  `scripts/restore.sh`, testée (voir plan de tests T-33). En production : chaque nuit, copie hors du serveur.
- **Migrations :** appliquées au démarrage du conteneur (`prisma migrate deploy`).
- **Mode démonstration :** `ALLOW_TIME_TRAVEL=true` permet à l'administrateur d'exécuter le cycle à une date
  simulée. **À désactiver en production.**

## 9. Fonctionnalités réalisées et limites connues

| Réalisé | Limites |
|---|---|
| Comptes, rôles, sessions | Un seul utilisateur par marchand |
| Membres, import CSV | Import CSV simple (virgule, sans guillemets) |
| Plans, échéances, liens permanents | Pas de proratisation ni de remise |
| Paiement Wave (code) et simulateur | **Wave réel non testé** (pas de compte marchand) ; Orange Money seulement simulé ; pas de remboursement depuis l'interface |
| Relances préparées, envoi d'un clic | Pas d'envoi entièrement automatique (API WhatsApp Business : perspective) |
| Suspension et réactivation | — |
| Paiement en espèces, reçus PDF vérifiables, paiement en plusieurs fois | Annulation limitée aux espèces (pas de remboursement Wave depuis Fayeeku) ; une inscription réactivée par des espèces annulées n'est suspendue de nouveau qu'au prochain cycle |
| Tableau de bord, rapports, historique, console admin | Indicateurs recalculés à chaque affichage (optimisation à prévoir si le volume grandit) |
| Tests, Docker, CI/CD, sauvegardes | Pipeline exécuté sur GitHub le 20 décembre 2026 (n° 50650306908) ; déploiement désactivé |

## 10. Origine du code

| Partie | Origine |
|---|---|
| Interface visuelle (mise en page, styles, graphiques) | Prototype généré avec **Google AI Studio** (commit `19fc80e`), puis modifié |
| Corrections, backend, branchement de l'interface sur l'API, tests, Docker, CI, diagrammes, documentation | Réalisés avec l'assistance de **Claude Code** (commits marqués `Co-Authored-By: Claude`), sous la direction et la validation de l'étudiant |
| Composants tiers | Bibliothèques open source listées dans `package.json` |

Détail daté : [`journal-ia.md`](journal-ia.md).
