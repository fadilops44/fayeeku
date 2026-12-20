# Plan de tests et résultats — Fayeeku

> Pour le chapitre 7 du mémoire. Tous les résultats ci-dessous ont été **réellement exécutés** : T-01 à T-53 le
> 6 novembre 2026 (preuves dans [`docs/preuves/2026-11-06/`](preuves/2026-11-06/)), T-54 à T-65 et la reprise de T-21,
> T-31 et T-33 le 20 décembre 2026, après la prélecture (preuves dans [`docs/preuves/2026-12-20/`](preuves/2026-12-20/),
> inventaire dans [`docs/preuves/README.md`](preuves/README.md)). Les tests non exécutés sont signalés comme tels.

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
| Unitaires (règles métier, sécurité) | Vitest 5 | `npm test` | **28/28** (25 le 6 nov.) |
| Intégration (API + PostgreSQL réel) | Vitest + Supertest | `npm test` | **38/38** (26 le 6 nov.) |
| De bout en bout (interface complète) | Chrome sans interface | `node --env-file=.env tests/e2e/parcours.mjs` | **21/21** (serveur de développement **et** image Docker de production) |
| Performance | script `tests/perf/latence.mjs` | voir § 5 | mesuré |
| Limite de la page publique (T-31) | script `tests/perf/limite-page-publique.mjs` | serveur redémarré, 70 requêtes | 60 × 200 puis 10 × 429 |
| Restauration | `scripts/backup.sh`, `scripts/restore.sh`, `scripts/verifier-restauration.sh` | voir § 6 | identique (19 contrôles) |
| Ergonomie mobile | `tests/e2e/capture-mobile.mjs` | 390 × 844 px | pas de débordement |

Preuves : [`tests-automatises.txt`](preuves/2026-12-20/tests-automatises.txt) (66 tests, 20 déc.), [`e2e/resultats.json`](preuves/2026-12-20/e2e/resultats.json) et ses captures ; versions du 6 novembre dans [`preuves/2026-11-06/`](preuves/2026-11-06/).

### Trois ensembles distincts, à ne pas additionner

| Ensemble | Ce que c'est | Nombre | Lien avec les autres |
|---|---|---|---|
| Cas de recette T-xx | Scénarios de vérification d'une exigence (tableau du § 3) | 65 définis : 61 exécutés et réussis, 4 non exécutés (T-37 à T-40) | Chaque cas indique sa preuve : test automatisé, parcours, script ou capture |
| Tests automatisés | Fonctions `it(...)` de Vitest (`server/tests/`) | 66 : 28 unitaires + 38 d'intégration | Un cas T-xx peut reposer sur plusieurs tests, et un test peut servir à plusieurs cas |
| Assertions du parcours | Vérifications du script `tests/e2e/parcours.mjs` dans Chrome | 21 | Preuve des cas marqués « e2e » (T-01, T-03, T-12, T-15, T-36…) |

Une exigence est dite **reliée à un cas de test** quand la matrice (§ 4) la rattache à un cas ; elle n'est dite
**vérifiée** que si ce cas a été exécuté et réussi. EF-05 est vérifiée **en simulation seulement** (T-37 non exécuté).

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
| T-21 | EF-08 | Échéance due | Cycles à J+1 h, J+49 h, J+60 h, J+74 h et J+20 sans envoi déclaré ; envoi déclaré à J+20 ; cycles 23 h puis 25 h après ; paiement | Aucune suspension tant que rien n'est déclaré envoyé ; pas avant 24 h ; suspension ; réactivation | Conforme (repris le 20 déc. après la règle R04) | ✅ | intégration |
| T-22 | EF-08 | Plan en pause 3 mois | Réactiver | Aucune échéance pour la période de pause | Prochaine échéance ≥ aujourd'hui | ✅ | intégration |
| T-23 | EF-08 | — | Cycle exécuté deux fois de suite | Rien créé en double | 0 échéance, 0 relance la 2ᵉ fois | ✅ | intégration, API |
| T-24 | EF-09 | Données démo | Ouvrir le tableau de bord | Retards détectés, chiffres calculés | « 4 échéances en retard », 100 000 FCFA | ✅ | e2e (capture 01) |
| T-25 | EF-10 | Paiement effectué | Ouvrir l'historique | Paiement tracé | « Paiement reçu » dans le journal | ✅ | e2e (capture 09) |
| T-26 | EF-11 | Compte admin | Console : marchands, cycle | Liste réelle ; rapport du cycle | Conforme | ✅ | e2e (capture 08) |
| T-27 | EF-12, ENF-SEC-04 | Connecté | Enregistrer des clés Wave | Chiffrées en base, jamais renvoyées | Conforme | ✅ | intégration |
| T-28 | EF-12 | Connecté | Changer de mot de passe | Ancien exigé ; seul le nouveau fonctionne | Conforme | ✅ | intégration |
| T-29 | ENF-SEC-04 | — | Chiffrement : aller-retour, vecteur aléatoire, altération | Déchiffré ; chiffrés différents ; altération détectée | Conforme | ✅ | unitaire |
| T-30 | ENF-SEC-05 | — | 5 connexions réussies puis 12 échecs | Les réussites ne comptent pas ; 429 après 10 échecs | Conforme | ✅ | intégration |
| T-31 | ENF-SEC-05 | Serveur redémarré (compteur vide), une seule adresse, aucun autre trafic | 70 requêtes séquentielles sur la page publique en 0,24 s | Requêtes 1 à 60 acceptées, 61 à 70 refusées (429) | 60 × 200 puis 10 × 429, première 429 à la 61ᵉ ; même résultat en test d'intégration avec une adresse neuve | ✅ | [journal horodaté](preuves/2026-12-20/t31-limite-page-publique.txt), intégration |
| T-32 | ENF-PERF-01 | Image de production | 200 requêtes par point d'accès, dont la moitié par lots de 10 | p95 < 200 ms | p95 max 122 ms (tableau de bord, concurrence 10) | ✅ | performance.txt |
| T-33 | ENF-DISPO-01 | Base démo après le parcours | Sauvegarde, restauration dans une autre base, comparaison | Contenu identique, pas seulement le nombre de lignes | Empreinte identique pour les 13 tables, mêmes montants et statuts, 0 incohérence, 0 orphelin, mêmes contraintes et index ; 0,43 s | ✅ | [restauration.txt](preuves/2026-12-20/restauration.txt) |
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
| T-54 | EF-07, EF-08 | Relances préparées | Ouvrir la dernière relance dans WhatsApp sans confirmer l'envoi ; cycle à J+30 | Aucune suspension ; message « ouvert », pas « envoyé » | Conforme | ✅ | intégration |
| T-55 | EF-08 | Rappel J-1 préparé | Déclarer le J-1 envoyé ; cycles jusqu'à J+30 | Un rappel d'avant l'échéance ne permet pas la suspension | Conforme | ✅ | intégration, unitaire |
| T-56 | EF-07, EF-08 | Cycle arrêté 10 jours | Reprise à J+10 ; envoi déclaré ; cycles 23 h puis 25 h après | Une seule relance préparée ; suspension seulement 24 h après l'envoi déclaré | Conforme | ✅ | intégration |
| T-57 | EF-07, ENF-SEC-02 | Deux marchands | B ouvre ou déclare envoyé un message de A | 404, message inchangé | Conforme | ✅ | intégration |
| T-58 | EF-16 | Échéance de 10 500, option active | Verser 10 000, puis payer le reste sans montant | Reste de 500 payable en entier malgré le minimum de 1 000 ; échéance soldée | Conforme | ✅ | intégration |
| T-59 | EF-06, EF-16 | Deux sessions (Wave 4 000, Orange Money 6 000) | Deux notifications signées envoyées en même temps | Aucun montant perdu : versé 10 000, échéance payée | Conforme | ✅ | intégration |
| T-60 | EF-06, EF-14 | Session Wave ouverte | Solde encaissé en espèces, puis notification Wave, puis la même notification rejouée | Deux paiements réels comptés une fois chacun ; doublon ignoré ; « Trop-perçu » signalé | Versé 10 000 pour 5 000 dû, 2 paiements, 1 alerte | ✅ | intégration |
| T-61 | EF-17, EF-08 | Inscription suspendue puis réactivée par des espèces | Annuler l'encaissement ; cycle suivant | Échéance de nouveau à payer ; inscription de nouveau suspendue (relance déclarée depuis plus de 24 h) | Conforme | ✅ | intégration |
| T-62 | EF-08 | Échéance due | Deux cycles lancés au même instant, à J+7 h puis à la date de suspension | Une seule relance, une seule suspension | Conforme après correction de l'anomalie A-14 | ✅ | intégration |
| T-63 | EF-06, EF-08 | Paiement validé chez le fournisseur avant la suspension | Notification reçue après la suspension | Échéance payée, inscription réactivée | Conforme | ✅ | intégration |
| T-64 | ENF-SEC-01 | Session ouverte | Deux renouvellements simultanés avec le même cookie | Une seule nouvelle session (200 + 401) | Conforme après correction de l'anomalie A-15 | ✅ | intégration |
| T-65 | EF-15 | Membre « Ndèye Fatou Diop » | Nom sur la page publique du reçu et sur le PDF | Prénom et initiale seulement (« Ndèye D. ») | Conforme | ✅ | unitaire, intégration |

## 4. Matrice de traçabilité

| Exigence | Réalisation (composant) | Tests | Statut |
|---|---|---|---|
| EF-01 | `server/src/routes/auth.ts`, `services/auth.ts`, `hooks/useSession.tsx`, `pages/Auth.tsx` | T-01 à T-05 | ✅ |
| EF-02 | `routes/merchant.ts` (customers), `pages/Customers.tsx`, `components/CSVImportModal.tsx` | T-08, T-09 | ✅ |
| EF-03 | `routes/merchant.ts` (plans), `lib/schedule.ts`, `pages/Subscriptions.tsx` | T-10, T-11 | ✅ |
| EF-04 | `routes/pay.ts`, `pages/PaymentPage.tsx` | T-12 | ✅ |
| EF-05 | `services/payments.ts`, `payments/wave.ts`, `payments/simulator.ts`, `pages/SimulatorPage.tsx` | T-13, T-14 ; T-37 non exécuté | ✅ en simulation / ⚪ Wave réel non vérifié |
| EF-06 | `services/payments.ts` (applyPaymentEvent), `routes/webhooks.ts` | T-15, T-59, T-60, T-63 | ✅ (simulation) |
| EF-07 | `services/reminders.ts`, `services/billing.ts`, `services/messages.ts`, `routes/merchant.ts` (messages ouverts / déclarés envoyés), `pages/NotificationsPage.tsx` | T-18 à T-20, T-54, T-56, T-57 | ✅ |
| EF-08 | `services/billing.ts`, `services/reminders.ts` (shouldSuspend), `jobs/queue.ts`, `routes/merchant.ts` (pause) | T-21 à T-23, T-54 à T-56, T-61 à T-63 | ✅ |
| EF-09 | `pages/Dashboard.tsx`, `routes/merchant.ts` (overview) | T-24 | ✅ |
| EF-10 | `services/audit.ts`, `pages/History.tsx` | T-25 | ✅ |
| EF-11 | `routes/admin.ts`, `pages/AdminPanel.tsx` | T-26 | ✅ |
| EF-12 | `routes/merchant.ts` (settings), `routes/auth.ts` (password), `pages/Settings.tsx` | T-27, T-28 | ✅ |
| EF-13 | `routes/insights.ts` | T-38 non exécuté | ⚪ |
| EF-14 | `services/payments.ts` (recordCashPayment, settleInvoice), `pages/Payments.tsx` | T-41, T-42, T-43, T-49, T-60 | ✅ |
| EF-15 | `routes/receipts.ts`, `pages/ReceiptPage.tsx` | T-44, T-45, T-49, T-65 | ✅ |
| EF-16 | `services/payments.ts` (startCheckout), `pages/PaymentPage.tsx`, `pages/Subscriptions.tsx` | T-46 à T-49, T-58, T-59 | ✅ |
| EF-17 | `services/payments.ts` (cancelCashPayment), `routes/receipts.ts`, `pages/Payments.tsx` | T-50, T-51, T-53, T-61 | ✅ |
| ENF-SEC-01 | `services/auth.ts` | T-02, T-04, T-64 | ✅ |
| ENF-SEC-02 | `middlewares/auth.ts` (merchantIdOf), filtres des routes | T-06, T-07, T-42, T-51, T-57 | ✅ |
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

20 décembre 2026 : sauvegarde `pg_dump` de la base de démonstration (après le parcours complet), restauration dans une
base séparée, puis comparaison par `scripts/verifier-restauration.sh` : empreinte md5 du contenu de chacune des 13 tables
(lignes triées), montants dus et versés par statut, paiements par statut, jetons de reçus, cohérence entre montant versé
et somme des paiements réussis, lignes orphelines, nombre de contraintes et d'index. Les 19 contrôles sont identiques ;
restauration en 0,43 s. Voir [`restauration.txt`](preuves/2026-12-20/restauration.txt). (Le 6 novembre, seuls les
nombres de lignes avaient été comparés.)

**Ce que ce test ne couvre pas :** la reconstruction complète d'un serveur (système, Docker, proxy, certificats), non
réalisée faute de serveur ; la clé `APP_ENCRYPTION_KEY`, sans laquelle les clés Wave chiffrées des marchands sont
illisibles après restauration. Cette clé n'est pas dans la sauvegarde de la base : elle doit être conservée à part, dans
un gestionnaire de secrets, et sa présence vérifiée à chaque exercice de reprise (procédure : `docs/deploiement.md`).

## 7. Registre des anomalies

Anomalies trouvées pendant le développement et les tests, avec leur correction (historique Git). La colonne « Origine »
distingue les défauts hérités du prototype de départ, les erreurs de conception, les défauts de code, de configuration,
de dépendances ou de scripts de test. Plusieurs défauts ont été écrits **et** détectés avec l'aide de l'agent : la
colonne « Contrôle » indique le test qui les couvre désormais. Un test écrit par le même agent que le code peut
manquer la même erreur : les règles métier sensibles doivent donc aussi être vérifiées à la main (voir `docs/pipeline-agentique.md`).

| # | Anomalie | Origine | Découverte par | Correction | Contrôle qui la couvre |
|---|---|---|---|---|---|
| A-01 | Le bouton de création de plan appelait une fonction inexistante : l'application plantait. | Prototype hérité | Lecture du code (prototype initial) | Commit `6a50292` | Construction et types |
| A-02 | Trois membres de démonstration partageaient le même identifiant. | Prototype hérité | Lecture du code | Commit `6a50292` | Lecture humaine |
| A-03 | Création de lien impossible avec une apostrophe typographique ou un emoji dans le titre (`btoa`). | Prototype hérité | Revue du code | Commit `6a50292` | T-10 |
| A-04 | Les paiements enregistrés n'apparaissaient jamais dans le tableau de bord. | Prototype hérité | Lecture du code | Commit `6a50292`, puis remplacement par l'API | T-24, e2e |
| A-05 | Une échéance créée en retard était suspendue sans qu'aucune relance ne soit partie. | Conception (règle métier) | Test de l'API (cycle) | Règle de suspension : dernière relance + 24 h (commit `551770b`) | T-21, T-54 à T-56 |
| A-06 | La reprise d'un plan en pause aurait facturé toutes les périodes de la pause. | Conception (règle métier) | Revue du code | Saut des périodes écoulées + test T-22 | T-22 |
| A-07 | La limitation de connexion comptait aussi les connexions réussies. | Code (configuration) | Parcours e2e | `skipSuccessfulRequests` + test T-30 | T-30 |
| A-08 | Une apostrophe non échappée empêchait la compilation de la page d'accueil. | Code | Parcours e2e (page blanche) | Correction + construction ajoutée aux vérifications | Construction en CI |
| A-09 | Avatar généré par un service tiers (le nom de l'utilisateur lui était envoyé). | Prototype hérité | Revue visuelle | Initiale affichée localement | Revue humaine |
| A-10 | Dépendances vulnérables (4 critiques, `concurrently` en production). | Dépendances | `npm audit` | Déplacement en développement + correctifs ; risque restant documenté | npm audit (CI) |
| A-11 | Après une réinitialisation des données, une session ouverte provoquait une erreur serveur au lieu d'une déconnexion. | Code | Utilisation réelle (changement de nom refusé) | Le compte est relu à chaque requête : session révoquée proprement (commit `829bcb1`) | Test manuel |
| A-12 | Le test de blocage des connexions, une fois déclenché, faisait échouer les tests suivants (429). | Script de test | Ajout des tests EF-14 à EF-16 | Test du limiteur placé en dernier ; remplacé le 20 déc. par une adresse IP propre à chaque test de limitation | T-30, T-31 |
| A-13 | Un versement partiel n'apparaissait dans le tableau de bord, les rapports et la console d'administration qu'une fois l'échéance soldée ; les montants « en retard » ignoraient ce qui était déjà versé. | Conception (calcul) | Analyse des limites (après EF-16) | Calcul sur chaque versement à sa date (`services/collected.ts`, `routes/admin.ts`) + test T-52 | T-52 |
| A-14 | Deux cycles de facturation lancés au même instant suspendaient deux fois la même inscription (deux messages de suspension). | Code (concurrence) | Test ajouté après la prélecture (R08) | Suspension par mise à jour conditionnelle, comme les relances (commit `3213a83`) | T-62 |
| A-15 | Deux renouvellements de session simultanés avec le même cookie ouvraient deux sessions. | Code (concurrence) | Test ajouté après la prélecture (R08) | Révocation conditionnelle de l'ancien jeton (commit `3213a83`) | T-64 |
| A-16 | Le PDF du reçu affichait le nom complet du membre alors que la page publique n'affiche que le prénom et l'initiale. | Conception (données publiques) | Prélecture (R06) | Même règle pour la page et le PDF (commit `b141253`) | T-65 |
| A-17 | Nouvelle faille « élevée » dans une dépendance (`ws`, via le SDK Gemini) depuis l'audit du 6 novembre. | Dépendances | `npm audit` du 20 décembre | `npm audit fix` (version corrigée sans changement majeur) | npm audit (CI) |

## 8. Bilan de conformité

- **65 cas de recette définis : 61 exécutés et réussis**, aucun en échec, 4 non exécutés (T-37 à T-40), signalés comme limites.
- Ces cas s'appuient sur 66 tests automatisés et 21 assertions de parcours (voir § 2 : ces nombres ne s'additionnent pas).
- Toutes les exigences de priorité M sont **reliées** à au moins un cas réussi. EF-05 n'est vérifiée qu'**en simulation** :
  le code du paiement Wave réel suit la documentation officielle mais n'a pas pu être exécuté sans compte marchand.
- Deux défauts de concurrence (A-14, A-15) ont été trouvés grâce aux tests ajoutés après la prélecture, puis corrigés.

## 9. Limites des tests

- Le simulateur reproduit le format des notifications Wave ; la conformité au service Wave réel reste non testée (T-37).
- La réception des messages WhatsApp n'est pas vérifiable : Fayeeku distingue « préparé », « ouvert » et « envoi déclaré ».
- Les mesures de performance (T-32) sont locales : client et serveur sur la même machine, sans latence réseau.
- Aucun audit de sécurité indépendant, aucun test d'intrusion, aucun audit d'accessibilité (T-39).
- L'interruption du serveur au milieu d'une écriture n'est pas simulée ; chaque opération financière est une
  transaction SQL unique, annulée entièrement en cas d'erreur, mais ce comportement repose sur PostgreSQL et n'a pas été
  provoqué par un test.
- Le blocage par adresse IP suppose un proxy de confiance devant le serveur : sans proxy, l'en-tête `X-Forwarded-For`
  pourrait être falsifié ; plusieurs membres derrière une même adresse (réseau d'opérateur mobile) partagent la limite.
