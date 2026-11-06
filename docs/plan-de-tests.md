# Plan de tests et résultats — Fayeeku

> Pour le chapitre 7 du mémoire. Tous les résultats ci-dessous ont été **réellement exécutés** le 6 novembre 2026 ;
> les preuves sont dans [`docs/preuves/2026-11-06/`](preuves/2026-11-06/). Les tests non exécutés sont signalés comme tels.

## 1. Environnement de test

| Élément | Valeur |
|---|---|
| Poste | MacBook (Apple Silicon), macOS, Node.js 24.13 (développement) / 22 (image Docker) |
| Base de données | PostgreSQL 16 (Docker) — base dédiée `fayeeku_test` pour les tests automatisés ; un garde-fou refuse toute base dont le nom ne finit pas par `_test` |
| Navigateur | Google Chrome sans interface, piloté par le protocole DevTools |
| Données | Jeu de démonstration fictif (`npm run db:seed`) : 2 marchands, 8 membres, 2 plans, 20 échéances payées, 3 retards, 1 suspension |
| Paiements | Mode simulation : le simulateur envoie des notifications signées au format Wave, par une vraie requête HTTP |

## 2. Niveaux de test et commandes

| Niveau | Outil | Commande | Résultat |
|---|---|---|---|
| Vérification des types | TypeScript 5.8 | `npm run lint` | 0 erreur |
| Unitaires (règles métier, sécurité) | Vitest 5 | `npm test` | **25/25** |
| Intégration (API + PostgreSQL réel) | Vitest + Supertest | `npm test` | **26/26** |
| De bout en bout (interface complète) | Chrome sans interface | `node --env-file=.env tests/e2e/parcours.mjs` | **21/21** (serveur de développement **et** image Docker de production) |
| Performance | script `tests/perf/latence.mjs` | voir § 5 | mesuré |
| Restauration | `scripts/backup.sh` + `scripts/restore.sh` | voir § 6 | réussie |
| Ergonomie mobile | `tests/e2e/capture-mobile.mjs` | 390 × 844 px | pas de débordement |

Preuves : [`tests-automatises.txt`](preuves/2026-11-06/tests-automatises.txt), [`e2e-production/resultats.json`](preuves/2026-11-06/e2e-production/resultats.json) et ses 9 captures.

## 3. Cas de test

Statut : ✅ réussi, ❌ échoué, ⚪ non exécuté.

| Id test | Exigence | Préconditions | Étapes | Résultat attendu | Résultat observé | Statut | Preuve |
|---|---|---|---|---|---|---|---|
| T-01 | EF-01 | Compte démo existant | Connexion avec un mauvais mot de passe | Refus, message générique | « Email ou mot de passe incorrect » | ✅ | e2e, intégration |
| T-02 | EF-01, ENF-SEC-01 | Compte créé | Inscription, renouvellement de session, réutilisation de l'ancien jeton | Rotation ; réutilisation → toutes les sessions coupées | 200 puis 401 sur l'ancien et le nouveau jeton | ✅ | intégration |
| T-03 | EF-01 | Connecté | Recharger la page ; se déconnecter puis recharger | Session gardée ; puis plus de session | Conforme | ✅ | e2e |
| T-04 | ENF-SEC-01 | — | Lire le mot de passe en base | Haché bcrypt | Empreinte `$2…` | ✅ | intégration |
| T-05 | EF-01 | — | Inscription avec email existant / mot de passe de 5 caractères | 409 / 400 avec le champ en cause | Conforme | ✅ | intégration |
| T-06 | ENF-SEC-02 | 2 marchands | B lit, modifie, ou inscrit un membre de A | Rien de visible, 404 / 400 | Conforme | ✅ | intégration |
| T-07 | ENF-SEC-02 | — | Appel sans jeton ; marchand sur route admin | 401 ; 403 | Conforme | ✅ | intégration |
| T-08 | EF-02 | Connecté | Ajouter un membre depuis l'interface | Membre listé | Conforme | ✅ | e2e |
| T-09 | EF-02 | Connecté | Import de 2 membres, puis d'un fichier invalide | 2 importés ; refus sans rien importer | Conforme | ✅ | intégration |
| T-10 | EF-03 | Membre existant | Créer un plan sans membre, puis avec | Refus ; puis lien personnel affiché | Conforme | ✅ | e2e (capture 02) |
| T-11 | EF-03 | — | Calcul des dates (fin de mois, bissextile, trimestriel, annuel, personnalisé, unique, date de fin) | Dates exactes | 6 cas conformes | ✅ | unitaire |
| T-12 | EF-04 | Plan créé | Ouvrir le lien public | Montant, prénom ; ni téléphone ni email | Conforme | ✅ | e2e (capture 03), intégration |
| T-13 | EF-05 | Lien ouvert | Choisir Wave, payer, valider dans le simulateur | Redirection, retour, « Terminé » | Conforme | ✅ | e2e (captures 04, 05) |
| T-14 | EF-05 | Lien ouvert | Deux clics sur « Payer » | Une seule session | Même transaction | ✅ | intégration |
| T-15 | EF-06 | Paiement validé | Observer l'écran du marchand sans recharger | « Payé » + notification + reçu préparé | Visible en moins de 20 s | ✅ | e2e (capture 06), intégration |
| T-16 | ENF-SEC-03 | Session ouverte | Notification avec mauvais secret, montant faux, autre fournisseur, rejouée | 401 ; refusée ; refusée ; appliquée une fois | Conforme | ✅ | intégration |
| T-17 | ENF-SEC-03 | — | Signature : valide, corps modifié, autre secret, > 5 min, rotation, en-tête invalide | Accepté / refusé selon le cas | 6 cas conformes | ✅ | unitaire |
| T-18 | EF-07 | Échéance à venir | Enchaînement des étapes, pas de doublon, rattrapage après interruption | J-2 … RELANCE_3 une seule fois ; une seule relance après interruption | Conforme | ✅ | unitaire |
| T-19 | EF-07 | Données démo | Ouvrir « Relances » | Messages prêts avec bouton WhatsApp | Conforme | ✅ | e2e (capture 07) |
| T-20 | EF-07 | — | Numéros 77…, +221…, 00221… | `221XXXXXXXXX` dans le lien wa.me | Conforme | ✅ | unitaire |
| T-21 | EF-08 | Échéance due | Cycles à J+1 h, J+49 h, J+60 h, J+74 h, puis paiement | Relances ; pas de suspension avant 24 h ; suspension ; réactivation | Conforme | ✅ | intégration |
| T-22 | EF-08 | Plan en pause 3 mois | Réactiver | Aucune échéance pour la période de pause | Prochaine échéance ≥ aujourd'hui | ✅ | intégration |
| T-23 | EF-08 | — | Cycle exécuté deux fois de suite | Rien créé en double | 0 échéance, 0 relance la 2ᵉ fois | ✅ | intégration, API |
| T-24 | EF-09 | Données démo | Ouvrir le tableau de bord | Retards détectés, chiffres calculés | « 4 échéances en retard », 100 000 FCFA | ✅ | e2e (capture 01) |
| T-25 | EF-10 | Paiement effectué | Ouvrir l'historique | Paiement tracé | « Paiement reçu » dans le journal | ✅ | e2e (capture 09) |
| T-26 | EF-11 | Compte admin | Console : marchands, cycle | Liste réelle ; rapport du cycle | Conforme | ✅ | e2e (capture 08) |
| T-27 | EF-12, ENF-SEC-04 | Connecté | Enregistrer des clés Wave | Chiffrées en base, jamais renvoyées | Conforme | ✅ | intégration |
| T-28 | EF-12 | Connecté | Changer de mot de passe | Ancien exigé ; seul le nouveau fonctionne | Conforme | ✅ | intégration |
| T-29 | ENF-SEC-04 | — | Chiffrement : aller-retour, vecteur aléatoire, altération | Déchiffré ; chiffrés différents ; altération détectée | Conforme | ✅ | unitaire |
| T-30 | ENF-SEC-05 | — | 5 connexions réussies puis 12 échecs | Les réussites ne comptent pas ; 429 après 10 échecs | Conforme | ✅ | intégration |
| T-31 | ENF-SEC-05 | — | 70 requêtes en moins d'une minute sur la page publique | Refus au-delà de 60 | 15/20 requêtes en trop refusées (429) | ✅ | performance.txt |
| T-32 | ENF-PERF-01 | Image de production | 200 requêtes par point d'accès, dont la moitié par lots de 10 | p95 < 200 ms | p95 max 122 ms (tableau de bord, concurrence 10) | ✅ | performance.txt |
| T-33 | ENF-DISPO-01 | Base démo | Sauvegarde puis restauration dans une autre base | Données identiques | 2/9/29/21/9 avant et après, 0,77 s | ✅ | restauration.txt |
| T-34 | ENF-DISPO-01 | Image construite | Démarrer le conteneur | Migrations appliquées, santé « healthy » | Conforme | ✅ | § 7 |
| T-35 | ENF-ERGO-01 | — | Page de paiement et accueil à 390 px | Pas de défilement horizontal | Largeur du contenu = 390 px | ✅ | captures mobiles |
| T-36 | ENF-QUAL-01 | — | Parcours complet | Aucune erreur JavaScript | 0 erreur | ✅ | e2e |
| T-37 | EF-05 | Compte Wave Business + clé d'API | Paiement réel par Wave | Session Wave, webhook réel | — | ⚪ | Non exécuté : pas de compte marchand Wave |
| T-38 | EF-13 | Clé Gemini | Analyse IA du tableau de bord | Texte cohérent, sans chiffre inventé | — | ⚪ | Non exécuté : pas de clé configurée pour les tests |
| T-39 | ENF-ERGO-01 | — | Audit d'accessibilité (lecteur d'écran, contrastes) | — | — | ⚪ | Non exécuté |
| T-40 | ENF-PERF-01 | — | Charge à grande échelle (milliers de marchands) | — | — | ⚪ | Non exécuté : mesure limitée au jeu de démonstration |
| T-41 | EF-14 | Échéance de 10 000 FCFA | Encaisser 10 001, puis 4 000, puis 6 000, puis 1 | 400 ; partiel (reste 6 000, échéance à payer) ; soldée ; 404 | Conforme ; 2 reçus préparés, 2 lignes d'audit, saisie attribuée | ✅ | intégration |
| T-42 | EF-14, ENF-SEC-02 | Deux marchands | B encaisse l'échéance de A | Refus, rien n'est enregistré | 404, montant payé inchangé | ✅ | intégration |
| T-43 | EF-14, EF-08 | Inscription suspendue | Encaisser l'impayé en espèces | Inscription réactivée | ACTIVE | ✅ | intégration |
| T-44 | EF-15 | Paiement simulé réussi | Lire le reçu public, télécharger le PDF, tester un faux jeton | Reçu sans téléphone, mention simulé ; PDF valide ; faux jeton refusé | Conforme (`%PDF-`, 404) ; lien du reçu présent dans le message WhatsApp | ✅ | intégration, rendu PDF vérifié visuellement |
| T-45 | EF-15 | Tentative en attente | Lire la transaction | Pas de reçu tant que le paiement n'a pas réussi | `receiptToken` vide | ✅ | intégration |
| T-46 | EF-16 | Plan de 25 000 FCFA « en plusieurs fois » | Payer 500, 30 000, puis 10 000 et le reste | 400, 400, puis partiel et soldé ; relance sur 15 000 | Conforme | ✅ | intégration |
| T-47 | EF-16 | Plan sans l'option | Payer 10 000 sur 25 000 | Refus explicite | 400 « Ce paiement doit être réglé en une seule fois. » | ✅ | intégration |
| T-48 | EF-16, EF-08 | Inscription suspendue, option active | Verser une partie, puis le reste | Reste suspendue après le versement partiel, réactivée une fois soldée | Conforme | ✅ | intégration |
| T-49 | EF-14, EF-15, EF-16 | Compte démo | Interface : ligne « Partiel », fenêtre « Encaisser » avec montant excessif, page de paiement, page du reçu, faux reçu | Affichages corrects, message d'erreur, « Reçu introuvable » | Conforme, 0 erreur JavaScript | ✅ | [captures](preuves/2026-11-06/especes-recus-versements/) |
| T-50 | EF-17 | Échéance de 5 000 soldée en espèces, reçu WhatsApp en attente | Annuler sans motif, puis avec motif, puis une seconde fois ; ré-encaisser | 400 « Motif requis » ; échéance à payer (versé 0), reçu « annulé » (page et PDF), message en attente retiré, audit ; 400 ; 201 | Conforme | ✅ | intégration |
| T-51 | EF-17, ENF-SEC-02 | Paiement Wave réussi ; espèces d'un autre marchand | Annuler le paiement Wave ; annuler les espèces depuis le compte B | 400 (remboursement par l'opérateur) ; 404, paiement intact | Conforme | ✅ | intégration |
| T-52 | EF-09, EF-11 | 4 000 Wave (partiel) + 1 000 et 3 000 en espèces, 3 000 annulés | Console d'administration | Volume 5 000 ; commission 1,5 % sur les 4 000 Wave seulement | Conforme | ✅ | intégration |
| T-53 | EF-09, EF-17 | Démo dans la base de test (copie, pas la base de l'étudiant) | Interface : « Reçus » → « Annuler » sans motif, puis avec motif ; tableau de bord ; historique ; reçu | Motif exigé ; échéance « En retard » ; « Encaissé ce mois » 135 000 → 110 000 ; « Encaissement annulé » dans l'historique ; « Reçu annulé » | Conforme, 0 erreur JavaScript | ✅ | [captures](preuves/2026-11-06/annulation-encaissements/) |

## 4. Matrice de traçabilité

| Exigence | Réalisation (composant) | Tests | Statut |
|---|---|---|---|
| EF-01 | `server/src/routes/auth.ts`, `services/auth.ts`, `hooks/useSession.tsx`, `pages/Auth.tsx` | T-01 à T-05 | ✅ |
| EF-02 | `routes/merchant.ts` (customers), `pages/Customers.tsx`, `components/CSVImportModal.tsx` | T-08, T-09 | ✅ |
| EF-03 | `routes/merchant.ts` (plans), `lib/schedule.ts`, `pages/Subscriptions.tsx` | T-10, T-11 | ✅ |
| EF-04 | `routes/pay.ts`, `pages/PaymentPage.tsx` | T-12 | ✅ |
| EF-05 | `services/payments.ts`, `payments/wave.ts`, `payments/simulator.ts`, `pages/SimulatorPage.tsx` | T-13, T-14 ; T-37 non exécuté | ✅ (simulation) / ⚪ (Wave réel) |
| EF-06 | `services/payments.ts` (applyPaymentEvent), `routes/webhooks.ts` | T-15 | ✅ |
| EF-07 | `services/reminders.ts`, `services/billing.ts`, `services/messages.ts`, `pages/NotificationsPage.tsx` | T-18 à T-20 | ✅ |
| EF-08 | `services/billing.ts`, `jobs/queue.ts`, `routes/merchant.ts` (pause) | T-21 à T-23 | ✅ |
| EF-09 | `pages/Dashboard.tsx`, `routes/merchant.ts` (overview) | T-24 | ✅ |
| EF-10 | `services/audit.ts`, `pages/History.tsx` | T-25 | ✅ |
| EF-11 | `routes/admin.ts`, `pages/AdminPanel.tsx` | T-26 | ✅ |
| EF-12 | `routes/merchant.ts` (settings), `routes/auth.ts` (password), `pages/Settings.tsx` | T-27, T-28 | ✅ |
| EF-13 | `routes/insights.ts` | T-38 non exécuté | ⚪ |
| EF-14 | `services/payments.ts` (recordCashPayment, settleInvoice), `pages/Payments.tsx` | T-41, T-42, T-43, T-49 | ✅ |
| EF-15 | `routes/receipts.ts`, `pages/ReceiptPage.tsx` | T-44, T-45, T-49 | ✅ |
| EF-16 | `services/payments.ts` (startCheckout), `pages/PaymentPage.tsx`, `pages/Subscriptions.tsx` | T-46, T-47, T-48, T-49 | ✅ |
| EF-17 | `services/payments.ts` (cancelCashPayment), `routes/receipts.ts`, `pages/Payments.tsx` | T-50, T-51, T-53 | ✅ |
| ENF-SEC-01 | `services/auth.ts` | T-02, T-04 | ✅ |
| ENF-SEC-02 | `middlewares/auth.ts` (merchantIdOf), filtres des routes | T-06, T-07 | ✅ |
| ENF-SEC-03 | `payments/signature.ts`, `routes/webhooks.ts`, table `WebhookEvent` | T-16, T-17 | ✅ |
| ENF-SEC-04 | `lib/crypto.ts`, `config/env.ts`, `.gitignore` | T-27, T-29 | ✅ |
| ENF-SEC-05 | `express-rate-limit` dans `routes/auth.ts` et `routes/pay.ts` | T-30, T-31 | ✅ |
| ENF-PERF-01 | — | T-32 ; T-40 non exécuté | ✅ (prototype) |
| ENF-DISPO-01 | `/api/health`, `docker-compose.yml`, `scripts/` | T-33, T-34 | ✅ |
| ENF-ERGO-01 | Interface responsive | T-35 ; T-39 non exécuté | ✅ partiel |
| ENF-QUAL-01 | `tsc`, Vitest, e2e, `.github/workflows/ci.yml` | T-36 | ✅ |
| ENF-HON-01 | Retrait des contenus inventés (commit `031b907`) | revue manuelle | ✅ |

## 5. Mesure de performance (T-31, T-32)

Extrait de [`performance.txt`](preuves/2026-11-06/performance.txt) — image de production, client et serveur sur la même machine :

| Point d'accès | Mode | Médiane | p95 |
|---|---|---|---|
| `/api/health` | séquentiel / 10 simultanées | 0,7 / 2,5 ms | 1,1 / 4,0 ms |
| Page publique de paiement | séquentiel / 10 simultanées | 1,9 / 20,5 ms | 2,3 / 25,0 ms |
| Tableau de bord marchand | séquentiel / 10 simultanées | 6,8 / 80,7 ms | 9,4 / 122,2 ms |

**Limite :** sans latence réseau réelle, avec 9 membres et 29 échéances. Le tableau de bord recalcule le taux de
recouvrement plan par plan (une requête SQL par plan) : c'est le premier point à optimiser si le nombre de plans grandit.

## 6. Test de restauration (T-33)

Sauvegarde `pg_dump` de la base de démonstration, puis restauration dans une base séparée : décomptes identiques
(marchands / membres / échéances / transactions / audit = 2/9/29/21/9), restauration en 0,77 s. Voir
[`restauration.txt`](preuves/2026-11-06/restauration.txt).

## 7. Registre des anomalies

Anomalies trouvées pendant le développement et les tests, avec leur correction (historique Git) :

| # | Anomalie | Découverte par | Correction |
|---|---|---|---|
| A-01 | Le bouton de création de plan appelait une fonction inexistante : l'application plantait. | Lecture du code (prototype initial) | Commit `6a50292` |
| A-02 | Trois membres de démonstration partageaient le même identifiant. | Lecture du code | Commit `6a50292` |
| A-03 | Création de lien impossible avec une apostrophe typographique ou un emoji dans le titre (`btoa`). | Revue du code | Commit `6a50292` |
| A-04 | Les paiements enregistrés n'apparaissaient jamais dans le tableau de bord. | Lecture du code | Commit `6a50292`, puis remplacement par l'API |
| A-05 | Une échéance créée en retard était suspendue sans qu'aucune relance ne soit partie. | Test de l'API (cycle) | Règle de suspension : dernière relance + 24 h (commit `551770b`) |
| A-06 | La reprise d'un plan en pause aurait facturé toutes les périodes de la pause. | Revue du code | Saut des périodes écoulées + test T-22 |
| A-07 | La limitation de connexion comptait aussi les connexions réussies. | Parcours e2e | `skipSuccessfulRequests` + test T-30 |
| A-08 | Une apostrophe non échappée empêchait la compilation de la page d'accueil. | Parcours e2e (page blanche) | Correction + construction ajoutée aux vérifications |
| A-09 | Avatar généré par un service tiers (le nom de l'utilisateur lui était envoyé). | Revue visuelle | Initiale affichée localement |
| A-10 | Dépendances vulnérables (4 critiques, `concurrently` en production). | `npm audit` | Déplacement en développement + correctifs ; risque restant documenté |
| A-11 | Après une réinitialisation des données, une session ouverte provoquait une erreur serveur au lieu d'une déconnexion. | Utilisation réelle (changement de nom refusé) | Le compte est relu à chaque requête : session révoquée proprement (commit `829bcb1`) |
| A-12 | Le test de blocage des connexions, une fois déclenché, faisait échouer les tests suivants (429). | Ajout des tests EF-14 à EF-16 | Test du limiteur placé en dernier (défaut du test, pas de l'application) |
| A-13 | Un versement partiel n'apparaissait dans le tableau de bord, les rapports et la console d'administration qu'une fois l'échéance soldée ; les montants « en retard » ignoraient ce qui était déjà versé. | Analyse des limites (après EF-16) | Calcul sur chaque versement à sa date (`services/collected.ts`, `routes/admin.ts`) + test T-52 |

## 8. Bilan de conformité

- **49 cas exécutés, 49 réussis** ; 4 cas non exécutés (T-37 à T-40), signalés comme limites.
- Toutes les exigences de priorité M sont couvertes par au moins un test réussi, **sauf le paiement Wave réel**,
  dont le code suit la documentation officielle mais n'a pas pu être validé sans compte marchand.
