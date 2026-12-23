# Partie 3 — Mise en œuvre

Cette dernière partie décrit la réalisation de la solution (chapitre 6), sa vérification par les tests (chapitre 7), puis sa mise en service et l'usage d'un pipeline agentique (chapitre 8). Elle distingue ce qui a été réellement exécuté de ce qui est seulement prévu.

## Chapitre 6 — Réalisation et développement

### 6.1 Environnement de travail

Tableau: Environnement de développement
| Élément | Version utilisée |
|---|---|
| Poste | MacBook (processeur Apple Silicon), macOS |
| Node.js | 24.13 sur le poste ; 22 dans l'image Docker |
| TypeScript | 5.8 |
| Base de données | PostgreSQL 16 (conteneur Docker) |
| File de tâches | Redis 7 (conteneur Docker) |
| Conteneurs | Docker Desktop, Docker Compose |
| Gestion de versions | Git |
| Suivi des tâches | Trello |
| Éditeur | Visual Studio Code |
| Navigateur de test | Google Chrome, piloté sans interface pour les tests de bout en bout |
| Assistance IA | Claude Code (modèle Claude Opus 5.5, Anthropic) ; Google AI Studio pour le prototype initial |

Pour ne pas entrer en conflit avec d'autres projets du poste, des ports dédiés ont été choisis :

- 3010 pour l'interface ;
- 4100 pour l'API ;
- 5434 pour PostgreSQL ;
- 6381 pour Redis.

### 6.2 Organisation du dépôt

```
fayeeku/
├── App.tsx, index.tsx, types.ts      point d'entrée et types de l'interface
├── pages/                            15 pages (tableau de bord, paiements, page publique, reçu…)
├── components/                       composants partagés (boutons, pagination, fenêtres)
├── hooks/                            session, données du marchand, pagination
├── services/                         client de l'API, calculs partagés
├── server/
│   ├── src/
│   │   ├── config/                   configuration validée au démarrage
│   │   ├── routes/                   points d'accès HTTP (auth, merchant, pay, webhooks, receipts…)
│   │   ├── services/                 règles métier (paiements, cycle, relances, messages, audit)
│   │   ├── payments/                 fournisseurs Wave et simulateur, signature
│   │   ├── lib/                      calendrier, chiffrement, erreurs
│   │   ├── middlewares/              authentification, gestion des erreurs
│   │   └── jobs/                     planificateur BullMQ
│   └── tests/                        tests unitaires et d'intégration
├── prisma/                           schéma et migrations de la base
├── tests/                            parcours de bout en bout, mesure de performance
├── scripts/                          sauvegarde et restauration
├── docs/                             exigences, plan de tests, UML, preuves datées
├── Dockerfile, docker-compose.yml    conteneurisation
└── .github/workflows/ci.yml          pipeline CI/CD
```

Le code TypeScript représente environ 9 000 lignes, interface et serveur compris (mesure du 16 novembre 2026).

### 6.3 Composants développés et interactions

Le **serveur** a été entièrement écrit pendant le projet : le prototype initial n'en avait pas. Ses principaux composants sont :

- **Authentification** (`routes/auth.ts`, `services/auth.ts`) : inscription, connexion, renouvellement de session et déconnexion. Le renouvellement est renouvelé à chaque usage et la réutilisation d'un ancien jeton est détectée.
- **Espace marchand** (`routes/merchant.ts`) : membres, plans, échéances, relances, encaissements, paramètres et historique. Une seule requête de « vue d'ensemble » fournit tout ce qu'affiche l'interface.
- **Paiements** (`services/payments.ts`, `payments/`) : création des sessions, application des notifications, règlement des échéances, espèces et annulation. Wave et le simulateur respectent la même interface : passer de la démonstration au réel ne change pas le reste du code.
- **Cycle de facturation** (`services/billing.ts`, `services/reminders.ts`, `jobs/queue.ts`) : exécuté chaque heure par BullMQ, avec trois essais en cas d'échec.
- **Reçus** (`routes/receipts.ts`) : page publique de vérification et PDF avec QR code.
- **Administration** (`routes/admin.ts`) : statistiques de la plateforme, suspension d'un marchand, exécution du cycle à une date simulée pour la démonstration.

L'**interface** a été reprise du prototype puis branchée sur l'API. Les données fictives ont été supprimées. Un contexte React partagé recharge les données du marchand toutes les 15 secondes : un paiement apparaît chez le marchand sans qu'il recharge la page. Trois pages ont été créées :

- le simulateur de paiement ;
- la page de vérification des reçus ;
- la fenêtre des versements, avec l'annulation d'un encaissement.

### 6.4 Fonctionnalités réalisées

Les captures ci-dessous ont été prises le 6 novembre 2026, sauf celles de la page Relances et du reçu, refaites le 20 décembre 2026 après les corrections de prélecture. Elles proviennent du parcours automatique et des vérifications de l'interface. Toutes les données affichées sont fictives.

Le **tableau de bord** présente les indicateurs calculés sur les données : encaissé du mois, montant à encaisser, échéances en retard, nombre de membres. Un bandeau signale les retards et permet de préparer toutes les relances en un clic.

![Tableau de bord du marchand (capture du prototype, données fictives)](docs/preuves/2026-11-06/e2e-production/01-tableau-de-bord.png)

À la création d'un plan, chaque membre inscrit reçoit un **lien de paiement personnel**. Le marchand peut le copier ou l'envoyer directement par WhatsApp avec un message prérempli.

![Liens de paiement personnels générés à la création d'un plan (capture du prototype)](docs/preuves/2026-11-06/e2e-production/02-liens-de-paiement.png)

La **page publique de paiement** s'ouvre sans compte. Elle affiche le motif, le montant et la date, et rien de plus : ni téléphone ni email. Elle a été conçue pour le téléphone : à 390 pixels de large, elle ne déborde pas. En mode démonstration, un bandeau le signale.

![Page de paiement du membre sur téléphone, 390 px de large (capture du prototype)](docs/preuves/2026-11-06/paiement-mobile-390px.png)

Après validation dans le **simulateur**, qui joue le rôle de l'application Wave, le membre revient sur une page de confirmation. De son côté, le marchand voit l'échéance passer à « Payé » dans la page **Paiements**. Cette page regroupe une ligne par échéance, avec son statut :

- payé ;
- à venir ;
- en retard ;
- partiel ;
- impayé.

![Gestion des paiements : une ligne par échéance (capture du prototype)](docs/preuves/2026-11-06/e2e-production/06-paiements.png)

La page **Relances** regroupe les messages préparés par le cycle de facturation. Chaque message s'ouvre dans WhatsApp, prérempli avec le lien de paiement. Le gérant l'envoie, puis le confirme avec « J'ai envoyé le message ». Un message peut donc être « préparé », « ouvert dans WhatsApp, envoi à confirmer » ou déclaré envoyé ; seul ce dernier état compte pour la suspension (RM-04).

![Relances : message préparé, puis ouvert dans WhatsApp avec envoi à confirmer (capture du 20 décembre 2026, données fictives)](docs/preuves/2026-12-20/relances-deux-etapes.png)

Pour le **paiement en espèces**, le marchand clique sur « Encaisser » et saisit le montant reçu. Un montant supérieur au reste à payer est refusé avec un message explicite. Chaque versement produit un **reçu PDF**. Le reçu n'affiche que le prénom et l'initiale du nom du membre, et aucun numéro de téléphone : la page de vérification et le PDF sont accessibles à quiconque possède le lien. Le QR code ouvre la page de vérification, servie par Fayeeku. Cette page prouve qu'un enregistrement existe dans Fayeeku ; elle ne certifie pas à elle seule un versement auprès d'un opérateur. Sur un poste de démonstration, l'adresse du QR code est locale (127.0.0.1) : pour le scanner avec un téléphone, l'application doit être servie à une adresse que le téléphone peut joindre (annexe G).

![Reçu PDF d'un paiement en espèces fictif, avec QR code de vérification (capture du 20 décembre 2026)](docs/preuves/2026-12-20/recu-especes-pdf.png)

Un encaissement saisi par erreur peut être **annulé** depuis la fenêtre « Versements », avec un motif obligatoire. Le paiement n'est pas supprimé : il apparaît barré, avec la date, l'auteur et le motif. Son reçu affiche désormais « Reçu annulé ».

![Annulation d'un encaissement en espèces, conservé et tracé (capture sur une copie de test)](docs/preuves/2026-11-06/annulation-encaissements/3-annule.png)

Enfin, la **console d'administration** permet à l'exploitant de la plateforme de suivre les marchands et le volume des paiements. Elle permet aussi d'exécuter le cycle de facturation à une date simulée, pour la démonstration.

![Console d'administration de la plateforme (capture du prototype)](docs/preuves/2026-11-06/e2e-production/08-console-admin.png)

### 6.5 Extraits de code commentés

**Vérification de la signature d'une notification de paiement.** Cette fonction protège le système contre les fausses notifications. Elle suit le schéma documenté par Wave : un HMAC-SHA256 calculé sur l'horodatage et le corps brut de la requête. Elle procède en trois temps :

1. Elle rejette les notifications de plus de cinq minutes, pour empêcher le rejeu.
2. Elle compare les signatures à temps constant (`timingSafeEqual`), pour qu'un attaquant ne puisse pas deviner la signature octet par octet en mesurant le temps de réponse.
3. Elle accepte plusieurs signatures, pour couvrir un changement de secret.

```
export function verifySignature(secret, header, rawBody, now = new Date()) {
  if (!header) return { ok: false, reason: 'missing' };
  const parts = header.split(',').map((p) => p.trim().split('='));
  const timestamp = parts.find(([k]) => k === 't')?.[1];
  const signatures = parts.filter(([k, v]) => k === 'v1' && v).map(([, v]) => v);
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return { ok: false, reason: 'malformed' };
  // Rejette les notifications trop anciennes (rejeu)
  const age = Math.abs(now.getTime() / 1000 - Number(timestamp));
  if (age > MAX_AGE_SECONDS) return { ok: false, reason: 'expired' };
  const expected = Buffer.from(computeSignature(secret, timestamp, rawBody), 'hex');
  // Comparaison à temps constant ; plusieurs v1 possibles pendant un changement de secret
  const match = signatures.some((sig) => {
    const given = Buffer.from(sig, 'hex');
    return given.length === expected.length && crypto.timingSafeEqual(given, expected);
  });
  return match ? { ok: true } : { ok: false, reason: 'mismatch' };
}
```

**Règle de suspension.** La fonction est volontairement courte et sans effet de bord : elle se teste unitairement. Elle traduit la règle RM-04. La première version suspendait un membre dès J+3, même si aucune relance n'était partie, par exemple quand le serveur avait été arrêté plusieurs jours (anomalie A-05). La deuxième version attendait 24 h après la dernière relance **préparée** ; la prélecture a relevé qu'une relance préparée n'est pas forcément envoyée. La version finale s'appuie sur `lastReminderSentAt` : la date à laquelle le gérant a **déclaré** avoir envoyé une relance de retard (bouton « J'ai envoyé le message »). Ouvrir WhatsApp sans confirmer ne suffit pas.

```
export function shouldSuspend(dueAt, reminderStep, lastReminderSentAt, now) {
  if (now.getTime() < dueAt.getTime() + SUSPEND_AFTER_HOURS * HOUR) return false;   // pas avant J+3
  if (reminderStep < REMINDER_STEPS.length) return false;                              // toutes les étapes préparées
  if (!lastReminderSentAt || lastReminderSentAt.getTime() < dueAt.getTime()) return false; // relance de retard déclarée envoyée
  return now.getTime() >= lastReminderSentAt.getTime() + GRACE_AFTER_LAST_REMINDER_HOURS * HOUR; // 24 h pour payer
}
```

**Calcul du calendrier.** La n-ième échéance est calculée depuis la date de référence (`anchor`), et non depuis l'échéance précédente. La fonction `addMonthsClamped` ramène un jour inexistant au dernier jour du mois. Un plan commencé le 31 janvier tombe ainsi le 28 ou le 29 février, puis de nouveau le 31 mars.

```
export function periodDate(anchor, cadence, n) {
  switch (cadence.frequency) {
    case 'one_time':  return n === 0 ? new Date(anchor) : null;
    case 'daily':     return addDays(anchor, n);
    case 'weekly':    return addDays(anchor, 7 * n);
    case 'monthly':   return addMonthsClamped(anchor, n);
    case 'quarterly': return addMonthsClamped(anchor, 3 * n);
    case 'yearly':    return addMonthsClamped(anchor, 12 * n);
    // fréquence personnalisée : n × intervalle en jours, semaines ou mois
  }
}
```

Le code complet est dans le dépôt (version de référence : étiquette Git `memoire-final`, adresse en annexe F) ; seuls de courts extraits figurent dans le corps du mémoire.

### 6.6 Validation des entrées, erreurs, rôles et secrets

- **Validation des entrées.** Toutes les données reçues par l'API sont validées par des schémas Zod, avec des messages en français : montants entiers et bornés, téléphones, motifs. Les requêtes à la base passent par Prisma, qui utilise des requêtes paramétrées.
- **Gestion des erreurs.** Les erreurs métier ont un type dédié (`HttpError`) avec un code HTTP adapté : 400, 401, 403, 404 ou 409. Un intergiciel unique transforme toute erreur en réponse JSON lisible. Les erreurs inattendues sont journalisées avec la route concernée, sans détail interne renvoyé au client.
- **Rôles et permissions.** Deux rôles existent : marchand et administrateur. Chaque requête d'un marchand est filtrée par l'identifiant de son entreprise, lu dans le jeton signé et jamais dans la requête. Les données d'un autre marchand sont donc invisibles (réponse 404). Le compte est relu à chaque requête : une session est révoquée dès que le compte disparaît ou que le marchand est suspendu (anomalie A-11).
- **Protection des secrets.** Les secrets (signature des jetons, clé de chiffrement, secret du simulateur) sont dans le fichier `.env`, exclu de Git. La configuration est validée au démarrage : le serveur refuse de démarrer si un secret manque ou est trop court. Les clés Wave des marchands sont chiffrées en AES-256-GCM avant d'être enregistrées et ne sont jamais renvoyées à l'interface.

### 6.7 Difficultés rencontrées et solutions

Tableau: Difficultés rencontrées et solutions apportées
| Difficulté | Solution |
|---|---|
| Impossible de débiter automatiquement un membre (API Wave) | Reconception du produit autour du lien permanent, des rappels et de la suspension |
| Une session Wave expire en 30 minutes, mais le rappel part deux jours avant | Lien Fayeeku permanent ; la session Wave n'est créée qu'au moment du clic |
| Pas de compte Wave pour tester | Simulateur qui envoie de vraies notifications signées au format Wave, par une vraie requête HTTP |
| Un membre pouvait être suspendu sans avoir été prévenu (A-05) | Suspension conditionnée à la dernière relance plus 24 heures |
| Deux versements simultanés pouvaient fausser le « déjà payé » | Verrou de la ligne de l'échéance pendant le règlement |
| Les versements partiels n'apparaissaient pas dans les indicateurs (A-13) | Indicateurs calculés sur chaque versement, à sa date |
| Une erreur de saisie en espèces ne pouvait pas être corrigée | Annulation avec motif, sans suppression, tracée dans l'historique |
| Faux échecs des tests de l'interface : texte en majuscules par le style, espaces insécables dans les montants, attentes trop courtes | Corrections dans les scripts de test, jamais dans l'application pour faire passer un test |

### 6.8 Origine du code : réalisations personnelles, composants tiers et IA

Tableau: Origine des différentes parties du code
| Partie | Origine |
|---|---|
| Interface visuelle (mise en page, styles, graphiques) | Prototype généré avec Google AI Studio (commit `19fc80e`), puis modifié |
| Corrections, serveur, branchement de l'interface, tests, Docker, CI/CD, diagrammes, documentation technique | Réalisés avec l'assistance de Claude Code (commits marqués `Co-Authored-By: Claude`), sous la direction et la validation de l'étudiant |
| Choix fonctionnels (fonctionnalités retenues, ordre de réalisation, corrections demandées) | Étudiant : idée du produit à partir du cas IPTV, choix des secteurs visés et des tarifs, choix des fonctionnalités retenues et de leur ordre, demandes de corrections (comptage des versements, annulation des espèces), essais de l'application, présentation au vendeur IPTV, relecture et corrections du mémoire |
| Composants tiers | Bibliothèques libres listées dans `package.json` : React, Express, Prisma, BullMQ, Zod, PDFKit, qrcode, Helmet… |

L'étudiant doit pouvoir expliquer le code et les choix. L'appropriation s'appuie sur trois supports : la documentation technique du dossier `docs/` (architecture, règles métier, matrice de traçabilité), les tests automatisés, qui décrivent le comportement attendu de chaque fonction, et les essais de l'application dans le navigateur. Elle porte en priorité sur les parties les plus sensibles, à expliquer en soutenance : la vérification des notifications de paiement signées, le verrouillage de l'échéance lors d'un encaissement et le cycle de facturation horaire.

### 6.9 Historique des contributions

Tableau: Historique des commits
| Commit | Contenu |
|---|---|
| `19fc80e` | État initial du prototype généré avec Google AI Studio |
| `6a50292` | Correction des défauts bloquants de la démonstration |
| `551770b` | Serveur : API, base de données, paiements et relances |
| `031b907` | Branchement de l'interface sur l'API ; retrait des contenus inventés |
| `0883ed9` | Tests automatisés, image Docker, pipeline CI/CD, UML, sauvegardes |
| `b3fbb05` | Documentation et dernières vérifications |
| `945f8dd` | Numéro réel facultatif dans les données de démo pour tester les relances |
| `829bcb1` | Révocation de session si le compte disparaît ou si le marchand est suspendu |
| `8697127` | Pagination des listes |
| `ede7f28` | Paiement en espèces, reçus vérifiables, paiement en plusieurs fois |
| `0136663` | Documentation des exigences EF-14 à EF-16 |
| `df72938` | Versements comptés à leur date ; annulation d'un encaissement en espèces |
| `1447bf6` | Documentation de l'exigence EF-17 |

### 6.10 Fonctionnalités réalisées et limites connues

Tableau: Fonctionnalités réalisées et limites connues
| Réalisé | Limites |
|---|---|
| Comptes, rôles, sessions | Un seul utilisateur par marchand |
| Membres, import CSV | Import CSV simple (virgule, sans guillemets) |
| Plans, échéances, liens permanents | Pas de remise ni de calcul au prorata |
| Paiement Wave (code) et simulateur | **Wave réel non testé** ; Orange Money seulement simulé ; pas de remboursement depuis l'interface |
| Relances préparées, envoi d'un clic | Pas d'envoi entièrement automatique (API WhatsApp Business : perspective) |
| Suspension et réactivation | — |
| Espèces, reçus vérifiables, paiement en plusieurs fois, annulation | Annulation limitée aux espèces ; une inscription réactivée par des espèces ensuite annulées n'est suspendue de nouveau qu'au cycle suivant |
| Tableau de bord, rapports, historique, console d'administration | Indicateurs recalculés à chaque affichage (à optimiser si le volume augmente) |
| Tests, Docker, CI/CD, sauvegardes | Préproduction en ligne sur AWS depuis le 23 décembre 2026 (données fictives) ; production réelle pas encore réalisée |

## Chapitre 7 — Tests et validation du système

### 7.1 Démarche et environnement

Le plan de tests est construit à partir des exigences du chapitre 2 : chaque exigence est reliée à au moins un cas de test. Tous les résultats présentés ont été **réellement exécutés** : T-01 à T-53 le 6 novembre 2026, puis, après la prélecture, T-54 à T-65 et la reprise de T-21, T-31 et T-33 le 20 décembre 2026. Les preuves sont conservées dans le dépôt (`docs/preuves/2026-11-06/` et `docs/preuves/2026-12-20/`), avec un inventaire qui relie chaque cas à son fichier, sa commande, son environnement et la version du code (`docs/preuves/README.md`). Les tests non exécutés sont signalés comme tels.

Tableau: Environnement de test
| Élément | Valeur |
|---|---|
| Poste | MacBook (Apple Silicon), macOS ; Node.js 24.13 (développement) et 22 (image Docker) |
| Base de données | PostgreSQL 16 ; base dédiée `fayeeku_test` pour les tests automatisés, avec un garde-fou qui refuse toute base dont le nom ne finit pas par `_test` |
| Navigateur | Google Chrome sans interface, piloté par le protocole DevTools |
| Données | Jeu de démonstration fictif : 2 marchands, 8 membres (9 avec le numéro de test facultatif utilisé pour les mesures), 2 plans, 20 échéances payées, retards et une suspension |
| Paiements | Mode simulation : le simulateur envoie des notifications signées au format Wave, par une vraie requête HTTP |

### 7.2 Niveaux de test

Tableau: Niveaux de test et résultats
| Niveau | Outil | Commande | Résultat |
|---|---|---|---|
| Vérification des types | TypeScript 5.8 | `npm run lint` | 0 erreur |
| Unitaires (règles métier, sécurité) | Vitest 5 | `npm test` | **28/28** (25 le 6 novembre) |
| Intégration (API et vraie base PostgreSQL) | Vitest + Supertest | `npm test` | **38/38** (26 le 6 novembre) |
| Bout en bout (interface complète) | Chrome sans interface | `tests/e2e/parcours.mjs` | **21/21**, contre le serveur de développement **et** contre l'image Docker de production |
| Performance | `tests/perf/latence.mjs` | voir 7.4 | mesuré |
| Limite de la page publique (T-31) | `tests/perf/limite-page-publique.mjs` | voir 7.4 | 60 acceptées, 10 refusées |
| Restauration | `scripts/backup.sh`, `scripts/restore.sh`, `scripts/verifier-restauration.sh` | voir 7.5 | contenu identique |
| Ergonomie mobile | `tests/e2e/capture-mobile.mjs` | 390 × 844 px | pas de débordement |

**Trois ensembles à ne pas additionner.** Les **cas de recette** (T-01 à T-65) décrivent ce qu'il faut vérifier pour une exigence. Les **tests automatisés** (66 fonctions Vitest : 28 unitaires et 38 d'intégration) et les **assertions du parcours** (21 vérifications dans Chrome) sont les moyens de cette vérification : un cas peut reposer sur plusieurs tests, et un test peut servir à plusieurs cas. La colonne « Preuve » de l'annexe E indique, pour chaque cas, sur quoi il repose.

### 7.3 Cas de test

Le plan complet compte 65 cas de test (T-01 à T-65). Pour chacun, il indique :

- l'exigence vérifiée ;
- les préconditions et les étapes ;
- le résultat attendu et le résultat observé ;
- le statut et la preuve.

Il figure en annexe E. Le tableau ci-dessous en présente une sélection représentative, centrée sur les exigences les plus critiques.

Tableau: Sélection de cas de test
| Id | Exigence | Étapes | Résultat attendu | Résultat observé | Statut |
|---|---|---|---|---|---|
| T-02 | EF-01, ENF-SEC-01 | Renouveler la session, puis réutiliser l'ancien jeton | Rotation ; réutilisation → toutes les sessions coupées | 200, puis 401 sur l'ancien et le nouveau jeton | Réussi |
| T-06 | ENF-SEC-02 | Le marchand B lit, modifie ou inscrit un membre du marchand A | Rien de visible : 404 ou 400 | Conforme | Réussi |
| T-11 | EF-03 | Calcul des dates : fin de mois, année bissextile, trimestriel, annuel, personnalisé, unique, date de fin | Dates exactes | 6 cas conformes | Réussi |
| T-13 | EF-05 | Choisir Wave, payer, valider dans le simulateur | Redirection, retour, « Terminé » | Conforme | Réussi |
| T-16 | ENF-SEC-03 | Notification avec mauvais secret, montant faux, autre fournisseur, puis rejouée | 401 ; refusée ; refusée ; appliquée une seule fois | Conforme | Réussi |
| T-21 | EF-08 | Relances préparées jusqu'à J+20 sans envoi déclaré ; envoi déclaré ; cycles 23 h puis 25 h après ; paiement | Aucune suspension sans envoi déclaré ; pas avant 24 h ; suspension ; réactivation | Conforme | Réussi |
| T-23 | EF-08 | Cycle exécuté deux fois de suite | Rien de créé en double | 0 échéance et 0 relance la deuxième fois | Réussi |
| T-32 | ENF-PERF-01 | 200 requêtes par point d'accès, dont la moitié par lots de 10 | p95 < 200 ms | p95 maximal : 122 ms | Réussi |
| T-31 | ENF-SEC-05 | Serveur redémarré, 70 requêtes depuis une même adresse sur la page publique | Requêtes 1 à 60 acceptées, 61 à 70 refusées | 60 × 200 puis 10 × 429 | Réussi |
| T-33 | ENF-DISPO-01 | Sauvegarde, restauration dans une autre base, comparaison du contenu | Contenu identique | 19 contrôles identiques, 0,43 s | Réussi |
| T-41 | EF-14 | Encaisser 10 001, puis 4 000, 6 000 et 1 FCFA sur une échéance de 10 000 FCFA | Refus ; partiel ; soldée ; refus | Conforme | Réussi |
| T-44 | EF-15 | Lire le reçu public, télécharger le PDF, tester un faux jeton | Reçu sans téléphone, mention « simulé » ; PDF valide ; faux jeton refusé | Conforme | Réussi |
| T-46 | EF-16 | Payer 500, 30 000, puis 10 000 et le reste sur une échéance de 25 000 FCFA | Refus, refus, puis partiel et soldé | Conforme | Réussi |
| T-50 | EF-17 | Annuler sans motif, avec motif, une seconde fois ; encaisser de nouveau | Refus ; échéance à payer et reçu « annulé » ; refus ; accepté | Conforme | Réussi |
| T-54 | EF-07, EF-08 | Ouvrir la dernière relance dans WhatsApp sans confirmer l'envoi ; cycle à J+30 | Aucune suspension | Conforme | Réussi |
| T-58 | EF-16 | Échéance de 10 500 FCFA : verser 10 000, puis payer le reste | Reste de 500 payable malgré le minimum de 1 000 | Conforme | Réussi |
| T-60 | EF-06, EF-14 | Solde en espèces, puis notification Wave d'une session ouverte avant, puis la même notification rejouée | Chaque paiement réel compté une fois, doublon ignoré, trop-perçu signalé | Conforme | Réussi |
| T-62 | EF-08 | Deux cycles lancés au même instant | Une seule relance, une seule suspension | Conforme après correction (A-14) | Réussi |
| T-37 | EF-05 | Paiement réel par Wave | Session Wave et notification réelle | — | **Non exécuté** |

### 7.4 Mesure de performance

Tableau: Temps de réponse mesurés sur l'image de production
| Point d'accès | Médiane (séquentiel / 10 simultanées) | p95 (séquentiel / 10 simultanées) |
|---|---|---|
| Contrôle de santé `/api/health` | 0,7 / 2,5 ms | 1,1 / 4,0 ms |
| Page publique de paiement | 1,9 / 20,5 ms | 2,3 / 25,0 ms |
| Tableau de bord du marchand | 6,8 / 80,7 ms | 9,4 / 122,2 ms |

**Conditions et limites de la mesure.**

- Le client et le serveur étaient sur la même machine : aucune latence réseau réelle n'est incluse. Ces valeurs ne peuvent pas être généralisées à un serveur distant en production.
- Les données étaient celles du jeu de démonstration (9 membres, 29 échéances).
- Le tableau de bord recalcule le taux de recouvrement plan par plan, avec une requête par plan. C'est le premier point à optimiser si le nombre de plans augmente.
- Une charge à grande échelle n'a pas été testée (T-40). Ces mesures ne démontrent donc pas la tenue en charge d'une plateforme en production.

**Limitation de la page publique (T-31).** La version de prélecture annonçait « 15/20 requêtes en trop refusées », un résultat qui ne permettait pas de conclure : l'essai avait été lancé juste après la mesure de performance, alors que le compteur contenait déjà des requêtes. L'essai a été refait le 20 décembre dans des conditions contrôlées : serveur redémarré (compteur vide), une seule adresse, 70 requêtes en 0,24 seconde, donc dans la même fenêtre d'une minute. Les requêtes 1 à 60 ont reçu 200, les requêtes 61 à 70 ont reçu 429 ; le journal horodaté est dans `docs/preuves/2026-12-20/t31-limite-page-publique.txt`. Un test d'intégration vérifie le même comportement. Deux limites demeurent : le compteur est en mémoire et repart de zéro au redémarrage du serveur ; et plusieurs membres derrière une même adresse (réseau d'opérateur mobile) partagent la même limite. En production, l'adresse lue est celle transmise par le proxy de confiance (Caddy) ; sans proxy, l'en-tête `X-Forwarded-For` pourrait être falsifié (Express, s. d.).

### 7.5 Test de restauration

La base de démonstration a été sauvegardée avec `pg_dump`, restaurée dans une base séparée, puis comparée au-delà du simple nombre de lignes, par le script `scripts/verifier-restauration.sh` : empreinte du contenu de chacune des 13 tables, montants dus et versés par statut, paiements par statut, jetons des reçus, cohérence entre montant versé et somme des paiements réussis, absence de lignes orphelines, nombre de contraintes et d'index. Les 19 contrôles sont identiques ; la restauration a pris 0,43 seconde.

Ce test ne couvre ni la reconstruction complète d'un serveur, ni la clé de chiffrement `APP_ENCRYPTION_KEY`, qui n'est pas dans la sauvegarde : sans elle, les clés Wave chiffrées des marchands seraient illisibles. Sa conservation à part est décrite au chapitre 8.

### 7.6 Anomalies et corrections

Le registre complet, avec l'origine de chaque défaut et le contrôle qui le couvre désormais, figure dans `docs/plan-de-tests.md`. L'origine distingue les défauts hérités du prototype de départ (A-01 à A-04, A-09), les erreurs de conception (A-05, A-06, A-13, A-16), les défauts de code ou de configuration (A-07, A-08, A-11, A-14, A-15), de dépendances (A-10, A-17) et de script de test (A-12).

Tableau: Registre des anomalies
| N° | Anomalie | Origine | Correction et contrôle |
|---|---|---|---|
| A-01 | Le bouton de création de plan appelait une fonction inexistante : l'application plantait | Prototype hérité | Commit `6a50292` |
| A-02 | Trois membres de démonstration partageaient le même identifiant | Prototype hérité | Commit `6a50292` |
| A-03 | Création de lien impossible avec une apostrophe typographique ou un emoji dans le titre | Prototype hérité | Commit `6a50292` ; T-10 |
| A-04 | Les paiements enregistrés n'apparaissaient jamais dans le tableau de bord | Prototype hérité | Remplacement par l'API ; T-24 |
| A-05 | Une échéance créée en retard était suspendue sans qu'aucune relance ne soit partie | Conception | Règle de suspension revue ; T-21, T-54 à T-56 |
| A-06 | La reprise d'un plan en pause aurait facturé les périodes de la pause | Conception | Saut des périodes écoulées ; T-22 |
| A-07 | La limitation de connexion comptait aussi les connexions réussies | Configuration | Seuls les échecs sont comptés ; T-30 |
| A-08 | Une apostrophe non échappée empêchait la construction de la page d'accueil | Code | Construction ajoutée aux vérifications |
| A-09 | Avatar généré par un service tiers, à qui le nom de l'utilisateur était envoyé | Prototype hérité | Initiale affichée localement |
| A-10 | Dépendances vulnérables (4 critiques) | Dépendances | Mises à jour ; audit en CI |
| A-11 | Après une réinitialisation des données, une session ouverte provoquait une erreur serveur | Code | Compte relu à chaque requête |
| A-12 | Le test du blocage des connexions faisait échouer les tests suivants | Script de test | Adresse IP propre à chaque test de limitation |
| A-13 | Un versement partiel n'apparaissait dans les indicateurs qu'une fois l'échéance soldée | Conception | Calcul sur chaque versement ; T-52 |
| A-14 | Deux cycles simultanés suspendaient deux fois la même inscription | Code (concurrence) | Mise à jour conditionnelle ; T-62 |
| A-15 | Deux renouvellements de session simultanés ouvraient deux sessions | Code (concurrence) | Révocation conditionnelle ; T-64 |
| A-16 | Le PDF du reçu affichait le nom complet, contrairement à la page publique | Conception | Même règle pour les deux ; T-65 |
| A-17 | Nouvelle faille « élevée » dans la dépendance `ws` | Dépendances | Version corrigée ; audit en CI |

A-14 et A-15 ont été trouvés grâce aux tests de concurrence ajoutés après la prélecture. Chaque correction a été suivie d'une nouvelle exécution de l'ensemble des tests.

### 7.7 Bilan de conformité

- **65 cas de recette** définis : **61 exécutés et réussis**, aucun en échec, **4 non exécutés** (T-37 à T-40). Ils reposent sur 66 tests automatisés et 21 assertions de parcours.
- Toutes les exigences de priorité M sont **reliées** à au moins un cas réussi. **EF-05 n'est vérifiée qu'en simulation** : le code du paiement Wave réel suit la documentation officielle, mais il n'a pas pu être exécuté sans compte marchand. La conformité du simulateur au format décrit par Wave ne prouve pas la conformité au service réel.
- Les cas non exécutés ne sont jamais présentés comme réussis :
  - T-37 : paiement Wave réel, faute de compte ;
  - T-38 : analyse IA, faute de clé configurée ;
  - T-39 : audit d'accessibilité ;
  - T-40 : charge à grande échelle.

**Limites de la validation.**

- Les tests ont tous été exécutés sur un poste local, avec des données fictives (et, pour le pipeline, sur les machines de GitHub : section 8.2).
- L'interruption du serveur au milieu d'une écriture n'a pas été provoquée : chaque opération financière est une transaction SQL unique, annulée entièrement en cas d'erreur, mais ce comportement repose sur PostgreSQL et n'est pas démontré par un test.
- La réception des messages WhatsApp n'est pas vérifiable : seul l'envoi déclaré par le gérant est enregistré.
- La sécurité a été vérifiée exigence par exigence, mais aucun audit de sécurité indépendant ni test d'intrusion n'a été mené.
- Un seul test d'utilisation a eu lieu : la présentation de Fayeeku au vendeur d'abonnements IPTV à l'origine du projet (section 2.2). Aucun test n'a été mené avec une école, une salle de sport ou une association.

## Chapitre 8 — Déploiement CI/CD et cloud

Ce chapitre distingue trois niveaux :

- ce qui a été **réellement exécuté**, dont la mise en ligne d'une préproduction publique le 23 décembre 2026 ;
- ce qui est **prévu mais pas encore exécuté** : la production réelle (paiements Wave réels, données réelles) ;
- l'**architecture cible** de production et son évolution à grande échelle.

Tableau: Opérations réellement exécutées
| Opération | Résultat | Preuve |
|---|---|---|
| Construction de l'image Docker de production | Réussie (image de 1,43 Go) | Commande reproductible |
| Démarrage du conteneur de production avec PostgreSQL et Redis | Migrations appliquées, contrôle de santé « healthy », en-têtes de sécurité présents | Journaux du conteneur |
| Parcours de bout en bout contre l'image de production | 21/21 | `docs/preuves/2026-11-06/e2e-production/` |
| Mesure des temps de réponse sur l'image de production | p95 ≤ 122 ms | `performance.txt` |
| Sauvegarde et restauration | Contenu identique (19 contrôles, 20 déc.) | `docs/preuves/2026-12-20/restauration.txt` |
| Première exécution du pipeline sur GitHub Actions | Réussie le 20 décembre 2026 : 66 tests ; parcours 21/21 sur le serveur et 21/21 sur l'image ; image publiée | Exécution n° 50650306908 ; `docs/preuves/2026-12-20/ci-github.txt` |
| Création de l'infrastructure par Terraform | Serveur, adresse IP fixe, groupe de sécurité et clé SSH créés sur AWS ; contrôle suivant : « aucune modification » | `infra/terraform/aws-demo/` |
| Configuration du serveur par Ansible | 4 rôles appliqués ; rejoué, le playbook ne modifie plus rien (0 changement) | `infra/ansible/` |
| Mise en ligne de la version v1.0.0 par le pipeline | Réussie le 23 décembre 2026 : 67 tests, parcours 21/21 et 21/21, déploiement automatique, vérifications publiques réussies | Exécution n° 51337486298 ; `docs/deploiement-aws.md` |

**La préproduction est en ligne** à l'adresse https://16-171-91-56.sslip.io, avec un certificat HTTPS Let's Encrypt. Elle utilise des **données fictives** et des **paiements simulés** : ce n'est pas une production. La mise en production réelle, avec paiements Wave et données de vrais membres, reste à faire (section 8.3). Le test automatisé ajouté le 23 décembre vérifie que l'application indique sa version ; il porte le total à 67 tests.

### 8.1 Architecture et infrastructure cloud

**Modèle retenu : un serveur virtuel avec Docker Compose.**

Tableau: Comparaison des modèles d'hébergement
| Option | Avantages | Inconvénients | Verdict |
|---|---|---|---|
| Serveur virtuel + Docker Compose | Coût faible et prévisible, contrôle total, identique au poste de développement | Mises à jour du système à la charge de l'équipe | **Retenu** pour un lancement |
| Plateforme managée (PaaS) | Moins d'administration | Coût plus élevé ; PostgreSQL et Redis souvent facturés à part | Envisageable plus tard |
| Kubernetes | Montée en charge, haute disponibilité | Complexité disproportionnée pour un prototype | Écarté pour le lancement ; cible à grande échelle (section 8.3) |
| Fonctions à la demande | Paiement à l'usage | Inadapté aux tâches planifiées et aux connexions persistantes à la base | Écarté |

**Deux fournisseurs, deux usages.**

- **Préproduction réalisée : AWS**, région eu-north-1 (Stockholm), serveur EC2 m7i-flex.large (2 vCPU, 8 Go), Ubuntu 24.04, disque chiffré. Le compte utilise le plan gratuit d'AWS (crédits offerts aux nouveaux comptes, valables six mois) : **coût nul** pour la soutenance. Ce plan limite le compte à une seule région et se ferme à la fin des crédits : il ne convient pas à une production durable.
- **Production cible : Hetzner Cloud**, offre CPX22 (2 vCPU, 4 Go, 80 Go), région d'Helsinki, avec sauvegardes automatiques. Coût estimé : environ 14 711 FCFA par mois, sauvegardes et imprévus compris (chapitre 5). Le prix mensuel est plafonné : le coût ne peut pas dériver comme avec une facturation à l'usage. Choix à confirmer à la commande : l'offre était indiquée « momentanément indisponible » le 6 décembre 2026.

Dans les deux cas, l'hébergement est hors du Sénégal. Avec des données réelles (noms et téléphones des membres), les formalités auprès de la Commission de protection des données personnelles doivent être accomplies avant la mise en production. Un hébergeur situé au Sénégal reste une alternative à étudier.

**Infrastructure décrite par du code.** Le rôle de chaque outil est séparé :

- **Terraform** crée l'infrastructure : serveur, adresse IP fixe, groupe de sécurité (pare-feu réseau d'AWS) et clé SSH d'administration. Il écrit aussi la liste des serveurs à configurer (l'inventaire) pour Ansible. La connexion à AWS est temporaire (`aws login`) : aucune clé d'accès n'est stockée.
- **Ansible** configure le serveur, en quatre rôles : `common` (mises à jour, SSH par clé sans connexion root, pare-feu `ufw`, `fail2ban`, mises à jour de sécurité automatiques, utilisateur `deploy` sans mot de passe), `docker`, `caddy` (serveur mandataire HTTPS) et `fayeeku` (fichiers de l'application, démarrage, données fictives semées une seule fois, vérifications). Les secrets du serveur sont chiffrés avec `ansible-vault` et restent hors du dépôt.

---paysage
![Architecture de déploiement actuelle : préproduction AWS créée par Terraform, configurée par Ansible (réalisation personnelle)](docs/schemas/architecture-actuelle.png)
---portrait

Sur le serveur, l'application tourne dans Docker Compose : le conteneur de l'application (API et interface), PostgreSQL et Redis, avec des volumes persistants. **Caddy** est le seul point d'entrée web : il obtient et renouvelle seul le certificat Let's Encrypt. Le nom de domaine est fourni gratuitement par le service sslip.io, qui associe un nom à l'adresse IP du serveur.

Tableau: Environnements
| Environnement | Emplacement | Données | Paiements |
|---|---|---|---|
| Développement | Poste local | Démonstration fictive | Simulateur |
| Préproduction (**en ligne**) | Serveur AWS EC2, https://16-171-91-56.sslip.io ; comptes de démonstration aux mots de passe générés au hasard | Démonstration fictive | Simulateur ; date simulée autorisée pour la démonstration |
| Production (prévue) | Serveur Hetzner, domaine propre en HTTPS | Réelles | Wave réel ; date simulée désactivée |

**Réseau et accès.** Le filtrage se fait à trois niveaux :

- le groupe de sécurité AWS n'ouvre que les ports 22, 80 et 443 ;
- le pare-feu `ufw` du serveur applique la même règle ;
- l'application, PostgreSQL et Redis n'écoutent que sur l'adresse locale du serveur (`127.0.0.1`).

SSH n'accepte que les clés, sans mot de passe ni connexion root, et `fail2ban` bloque les essais répétés. Le port 22 reste ouvert à Internet, car les machines de GitHub Actions n'ont pas d'adresse fixe : c'est un écart assumé pour la démonstration (cible : accès par VPN).

### 8.2 Intégration et livraison continues

Trois modes sont à distinguer :

- **L'intégration continue** vérifie automatiquement chaque modification : construction et tests.
- **La livraison continue** produit à chaque modification une version prête à déployer, mais la mise en ligne reste soumise à une décision.
- **Le déploiement continu** met en ligne automatiquement chaque modification.

**Mode retenu : intégration continue à chaque envoi de code, et mise en ligne déclenchée par une étiquette de version.** Un simple envoi sur `main` est testé, mais n'est jamais déployé : une modification en cours ne peut pas partir en ligne par erreur. La décision de livrer est prise en créant une étiquette de version (par exemple `v1.0.0`) sur un commit de `main`. La préproduction est alors mise à jour automatiquement. Pour la future production, l'environnement GitHub « production » exige en plus l'approbation du propriétaire du dépôt (GitHub, s. d.) : pour un service qui touche à de l'argent, une mise en production mérite une validation explicite.

---paysage
![Pipeline CI/CD actuel : tests à chaque envoi, mise en ligne par étiquette de version (réalisation personnelle)](docs/schemas/pipeline-actuel.png)
---portrait

Tableau: Étapes du pipeline CI/CD
| Étape | Déclencheur | Contenu | Bloquant si |
|---|---|---|---|
| `qualite` | Tout envoi sur `main` ou `develop`, toute proposition de modification, toute étiquette de version | Installation, types, tests unitaires et d'intégration sur PostgreSQL, construction, audit des dépendances | Erreur de type, test en échec, construction impossible, faille critique |
| `e2e` | Après `qualite` | Application démarrée, données de démonstration, parcours complet dans Chrome ; captures conservées | Une vérification échoue |
| `image` | Après `e2e` | Construction de l'image (la version y est inscrite) ; **démarrage de cette image** et parcours complet contre elle ; publication sur le registre GHCR avec l'identifiant du commit, et le numéro de version pour une étiquette | Construction, démarrage ou parcours en échec |
| `deploiement` | Après `image`, **uniquement pour une étiquette `v*.*.*`** | Contrôle que l'étiquette pointe sur un commit de `main` ; connexion SSH (empreinte du serveur vérifiée) ; téléchargement de l'image de la version, redémarrage, contrôle de santé ; puis vérifications depuis Internet | SSH, santé ou une vérification publique en échec, dont une ancienne version encore en ligne |

**Vérifications après déploiement.** Depuis Internet, en HTTPS, le pipeline vérifie : le contrôle de santé et la base de données ; **la version en ligne**, qui doit être celle de l'étiquette ; l'interface ; le refus de l'espace marchand sans connexion (401) ; un reçu inexistant (404) ; l'en-tête HTTPS strict (HSTS). Si l'ancienne version répond encore, l'étape échoue.

**Traçabilité.** Le lien est complet entre l'étiquette, le commit, l'image, son empreinte et la version affichée par `/api/health`. L'image déployée est **celle qui a été testée** par le parcours complet, sans être reconstruite.

**Secrets.** Les secrets du déploiement (adresse du serveur, clé SSH dédiée de l'utilisateur `deploy`, empreinte attendue du serveur) sont stockés dans l'environnement GitHub « preprod », qui n'accepte que les étiquettes de version. Ceux de l'application sont dans le fichier `.env` du serveur, écrit par Ansible depuis le coffre chiffré. Les étapes `e2e` et `image` génèrent leurs propres secrets jetables. Aucun secret n'est dans le dépôt ni dans les journaux. La configuration du pipeline figure en annexe H.

### 8.3 Mise en production et exploitation

**Procédure de mise en ligne d'une version.**

1. Vérifier que le commit à livrer est sur `main` et que son pipeline est vert.
2. Créer et envoyer l'étiquette : `git tag -a v1.1.0 -m "…"` puis `git push origin v1.1.0`.
3. Le pipeline reteste, publie l'image `:v1.1.0`, la déploie et vérifie l'adresse publique (environ 6 minutes).
4. Pour la production réelle, s'y ajoutent : une sauvegarde avant la mise à jour (`scripts/backup.sh`) et l'approbation dans l'environnement « production ».

**Retour arrière.**

- Il suffit de redéployer l'étiquette précédente.
- Les migrations Prisma ne s'annulent pas automatiquement. La règle retenue est donc de n'écrire que des migrations **additives** : on ajoute des colonnes et des tables, on n'en supprime pas dans la même version. La version précédente reste ainsi compatible avec la base. Les trois migrations ajoutées après la migration initiale respectent cette règle.
- En dernier recours, on restaure la dernière sauvegarde, avec la perte des écritures intervenues depuis.

Tableau: Supervision
| Quoi | En préproduction (réalisé) | En production (prévu) |
|---|---|---|
| Disponibilité | Contrôles de santé Docker ; vérifications publiques à chaque déploiement | Sonde externe sur `/api/health` avec alerte. Docker ne redémarre pas un conteneur seulement « en mauvaise santé » (Docker, s. d.) : le redémarrage reste manuel |
| Erreurs | Journaux des conteneurs (taille limitée) et de Caddy | Idem, centralisés |
| Cycle de facturation | Trace horaire ; entrée dans le journal d'audit | Idem |
| Tentatives de fraude | Notifications refusées tracées dans le journal d'audit | Idem |
| Sauvegardes | Non programmées (données fictives) | Tâche quotidienne ; test de restauration mensuel |

**Responsabilités et limites de disponibilité.** Avec un seul serveur, une panne de la machine rend le service indisponible jusqu'à sa remise en route. Grâce à Terraform et Ansible, un serveur neuf se reconstruit en quelques minutes ; les données reviennent de la dernière sauvegarde. Cette limite est acceptable pour un lancement. L'exploitation est assurée par l'étudiant. Le délai de rétablissement visé est de 24 heures, avec une perte de données limitée à la dernière sauvegarde quotidienne.

**Sauvegardes, clé de chiffrement et reprise.** En production, les sauvegardes de la base seront faites chaque nuit et gardées 14 jours sur le serveur ; l'option de l'hébergeur conservera en plus 7 copies quotidiennes du serveur entier. La clé `APP_ENCRYPTION_KEY`, indispensable pour relire les clés Wave chiffrées des marchands, n'est pas dans la sauvegarde : elle est conservée à part. Seule la restauration de la base a été exercée (section 7.5).

**Évolution à grande échelle.** Quand le nombre de marchands le justifiera, l'architecture pourra évoluer vers plusieurs serveurs : Kubernetes, Argo CD pour un déploiement piloté par Git, base de données répliquée, coffre de secrets, supervision complète. Ce schéma est une perspective, pas une réalisation.

---paysage
![Architecture cible à grande échelle, proposée en perspective (réalisation personnelle)](docs/schemas/architecture-cible-mature.png)
---portrait

### 8.4 Éléments fournis pour le déploiement

Tableau: Éléments attendus pour le déploiement et état
| Élément attendu | État |
|---|---|
| Schéma cloud | Fourni : architecture actuelle (préproduction AWS), architecture cible de production, architecture à grande échelle |
| Guide de déploiement | Fourni : sections 8.1 à 8.3, annexe F, `docs/deploiement-aws.md` |
| Configuration du pipeline sans secret | Fournie (annexe H) |
| Preuve d'une exécution du pipeline avec son statut | Fournie : exécution n° 51337486298 du 23 décembre 2026, réussie (4 étapes sur 4) |
| Identifiant de la version déployée | **v1.0.0** = commit `a329e85`, image `ghcr.io/fadilops44/fayeeku:v1.0.0`, empreinte `sha256:0f54f24b…` |
| Tests après déploiement | Réussis depuis Internet : santé et base, version en ligne = v1.0.0, interface, 401 sans connexion, 404, HSTS |
| Procédure de retour arrière | Fournie (section 8.3) : redéployer l'étiquette précédente |
| Chiffrage du cloud | Préproduction : 0 FCFA (crédits AWS). Production : environ 176 532 FCFA sur 12 mois (182 884 FCFA la première année avec le domaine), chapitre 5 |

### 8.5 Pipeline agentique

#### 8.5.1 Rôle et statut

Le pipeline agentique utilisé dans ce projet sert à l'**assistance au développement**. À partir d'une demande cadrée de l'étudiant, un agent d'IA travaille en cinq temps :

1. il lit le code ;
2. il propose et applique des modifications ;
3. il exécute les contrôles automatiques ;
4. il remet un résultat à l'étudiant ;
5. l'étudiant valide ou demande une correction.

Ce pipeline est distinct du pipeline CI/CD. Le pipeline CI/CD construit, teste et livre les versions. L'agent, lui, propose des modifications, qui restent soumises aux mêmes contrôles.

**Statut :**

- **opérationnel** pour l'assistance au développement : il a été réellement utilisé pour ce projet ;
- **seulement conçu** pour une revue automatique dans la CI (section 8.5.5).

#### 8.5.2 Objectif et architecture

Tableau: Caractéristiques du pipeline agentique
| Élément | Contenu |
|---|---|
| Cas d'usage | Analyse du prototype, développement, tests, documentation technique |
| Entrées | Demande de l'étudiant en langage naturel ; code du dépôt ; documentation publique consultée (documentation Wave) |
| Sorties | Modifications enregistrées dans Git (commits marqués), documentation, rapports de tests |
| Critères de réussite | Types sans erreur, tests et parcours complet réussis, validation par l'étudiant |
| Agent et modèle | Un agent unique : Claude Code, avec le modèle Claude Opus 5.5 (Anthropic), exécuté dans le terminal du poste |
| Outils accessibles | Lecture et écriture de fichiers dans le dossier du projet ; terminal (npm, Docker, Git, client PostgreSQL) ; recherche web ; Chrome sans interface |
| Mémoire entre les étapes | Contexte de la conversation et notes de travail locales ; l'historique Git fait foi |

**Un seul agent suffit.** Les tâches sont séquentielles et partagent le même contexte. Le recours à plusieurs agents n'aurait rien apporté de justifiable ici.

Le flux suit les étapes proposées par le canevas :

1. Demande cadrée par l'étudiant.
2. Plan de travail établi par l'agent.
3. Exécution des tâches autorisées.
4. Contrôles automatiques : types, tests, parcours complet.
5. Revue humaine par l'étudiant.
6. Enregistrement dans Git.

En cas d'échec d'un contrôle, l'agent corrige et relance la vérification avant de remettre son résultat. Le travail s'arrête quand tous les contrôles passent, ou quand une décision revient à l'étudiant.

#### 8.5.3 Mise en œuvre et contrôle des actions

- **Données :** uniquement des données fictives. Les secrets sont générés localement dans `.env` ; ils ne sont jamais affichés dans la conversation ni versionnés.
- **Isolation :** les tests tournent sur une base dédiée, protégée par un garde-fou. Une vérification de l'interface a même été faite sur une copie séparée de l'application, pour ne pas modifier les données de démonstration de l'étudiant.
- **Actions sensibles :** l'agent n'a ni déployé, ni supprimé de données réelles. La publication du dépôt sur GitHub, demandée par la prélecture, a été décidée par l'étudiant. Une sauvegarde complète du projet a été faite avant la première modification.
- **Autorisations réellement configurées :** l'outil fonctionnait dans son mode d'autorisation « auto » (la plupart des commandes sans approbation au cas par cas, les actions jugées sensibles soumises à confirmation), sans liste d'autorisations propre au projet. Le garde-fou de la base de test est une restriction **technique** ; les autres règles (ne pas réinitialiser la base de l'étudiant, ne jamais versionner `.env`) sont des **consignes écrites**, pas des restrictions techniques. Aucune limite de durée, de nombre d'actions ou de coût n'était configurée (Anthropic, s. d.-b).
- **Contenus récupérés :** les documents et pages web consultés sont traités comme des données à analyser, jamais comme des instructions.
- **Traçabilité :** chaque étape correspond à un commit séparé et marqué. Le journal d'usage de l'IA (annexe B) résume chaque usage.
- **Proposition et décision :** la proposition de l'agent est distincte de la décision de livraison. L'étudiant a choisi les fonctionnalités à réaliser parmi celles proposées, et la mise en production passera par l'approbation humaine prévue dans le pipeline CI/CD.

#### 8.5.4 Évaluation

Tableau: Évaluation du pipeline agentique
| Mesure | Valeur observée |
|---|---|
| Anomalies enregistrées et corrigées | 17 (registre A-01 à A-17). Elles n'ont pas toutes la même origine : 5 sont héritées du prototype, d'autres viennent de la conception, du code, des dépendances ou des scripts de test (section 7.6). 9 ont été détectées par les contrôles automatiques : tests (A-05, A-12, A-14, A-15), parcours complet (A-07, A-08) et audit des dépendances (A-10, A-17) ; les autres par lecture du code, utilisation, analyse des limites ou prélecture (A-16) |
| Faux échecs dus aux scripts de test eux-mêmes | Une dizaine, tous corrigés dans le script et non dans l'application |
| Erreurs de l'agent rattrapées par les contrôles | Apostrophe non échappée qui empêchait la construction (A-08) ; tests mal écrits ; capture mobile faussée par la largeur minimale de Chrome ; sélecteurs de test sensibles aux majuscules |
| Interventions humaines | Choix du périmètre, des fonctionnalités et des corrections ; validation des résultats ; décision de ne pas modifier les données de l'étudiant |
| Durée et coût | Sessions du 31 octobre, du 6 novembre, du 16 au 19 novembre, du 6, du 18 et du 20 décembre 2026. Aucun paiement par l'étudiant ; la consommation de ressources (durée exacte, nombre d'appels, jetons) n'a pas été mesurée, elle n'est donc pas nulle mais inconnue |
| Variabilité des réponses | Non mesurée : les cas essentiels n'ont pas été répétés |
| Tentatives de détournement des instructions | Cas défini à l'avance (instruction malveillante placée dans les données), **non exécuté** |
| Outil indisponible | Observé deux fois en situation réelle : Word bloqué par une boîte de dialogue (6 décembre), Chrome sans réponse pendant un changement de page (20 décembre) ; l'agent n'a pas forcé, et des délais ont été ajoutés au script de parcours |
| Erreur de l'agent rattrapée | Le 6 décembre, le script qui pilotait Word visait « le document actif » et a agi sur un autre document de l'étudiant (enregistré, exporté, fermé, sans modification de son contenu) ; l'agent l'a signalé, et le script cible désormais le mémoire par son nom |

**Comparaison avec une exécution sans agent.** Non mesurée : aucun gain de productivité chiffré n'est donc annoncé.

**Trace d'un cycle complet.** La correction de la règle de suspension après la prélecture (20 décembre 2026) est décrite pas à pas dans `docs/pipeline-agentique.md` (§ 4 bis) : la demande et le choix de l'étudiant (« changer le code »), le plan, les outils utilisés, la modification, un premier contrôle (12 échecs, dus aux tests eux-mêmes), un deuxième contrôle qui a révélé un vrai défaut (A-14), sa correction, puis la recherche d'un défaut du même type (A-15).

**Vérification humaine indépendante.** Un test écrit par le même agent que le code peut manquer la même erreur. Trois vérifications manuelles, à faire par l'étudiant sans l'agent, ont donc été définies : un calcul (reste à payer), une règle métier (date de suspension) et une sortie sensible (reçu public). L'étudiant les a faites le 22 décembre 2026 : les trois résultats sont conformes au logiciel (reste à payer de 0 FCFA, suspension possible le 20 décembre à 10 h, reçu et PDF affichant « Ibrahima F. » sans numéro de téléphone). Le détail est en annexe D. Trois vérifications restent un petit échantillon : elles complètent les tests sans les remplacer.

#### 8.5.5 Extension conçue, non réalisée : revue automatique dans la CI

Une étape supplémentaire du pipeline CI/CD ferait relire chaque proposition de modification par un agent :

1. **Déclencheur :** l'ouverture d'une proposition de modification.
2. **Entrées :** les seuls fichiers modifiés.
3. **Sortie :** un commentaire de revue (risques de sécurité, tests manquants), **sans droit d'écriture sur le code**.
4. **Contrôles :**
   - jeton aux permissions minimales ;
   - délai maximal de dix minutes ;
   - plafond de coût par exécution ;
   - repli manuel si l'agent est indisponible.
5. **Décision :** la fusion reste soumise aux contrôles CI et à l'approbation humaine ; l'avis de l'agent est seulement consultatif.
