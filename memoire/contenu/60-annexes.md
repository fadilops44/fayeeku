# Annexes

Les annexes sont numérotées par une lettre et appelées dans le texte.

- Annexe A — Déclaration relative à l'usage de l'IA
- Annexe B — Journal synthétique des usages de l'IA
- Annexe C — Matrice de traçabilité des exigences
- Annexe D — Suivi des retours de prélecture
- Annexe E — Plan de tests détaillé
- Annexe F — Guide d'installation et de démarrage
- Annexe G — Scénario de démonstration
- Annexe H — Configuration du pipeline CI/CD (sans secrets)
- Annexe I — Guide d'entretien proposé pour le recueil des besoins

---saut
## Annexe A — Déclaration relative à l'usage de l'IA

**Projet :** Fayeeku — plateforme SaaS de gestion des encaissements récurrents par mobile money

**Étudiant :** Serigne Fallou SECK

Je déclare avoir utilisé les outils suivants :

- **Google AI Studio (Gemini)**, en février et mars 2026, pour générer le prototype initial de l'interface ;
- **Claude Code (modèle Claude Opus 5.5, Anthropic)**, du 31 octobre au 20 décembre 2026, pour l'analyse du prototype, la correction de défauts, l'écriture du serveur, des tests, de la configuration de déploiement, des diagrammes, de la documentation technique, d'une première version de la rédaction de ce mémoire, de la vidéo de présentation et des corrections demandées par la prélecture.

Les parties concernées sont : le code du serveur, des tests et de la configuration de déploiement ; les corrections de l'interface ; la documentation technique du dossier `docs/` et les diagrammes UML ; une première version de tous les chapitres et annexes de ce mémoire, la page de garde, la recherche des sources et des prix (chapitres 1 et 5). Les remerciements, la dédicace et les acquis de la conclusion ont été mis en forme à ma demande, à partir de mes indications (mon encadreur et coach depuis l'Orange Digital Center, ma mère). La mise en forme des sections 2.1 et 2.2 a été faite à partir des informations que j'ai fournies sur le cas du vendeur IPTV ; aucun résultat n'y a été ajouté par l'IA.

J'ai effectué les vérifications suivantes : choix et validation des fonctionnalités proposées ; choix de conception pour les réserves de la prélecture (notamment la règle de suspension) ; essais de l'application dans le navigateur ; présentation de l'application au vendeur IPTV ; relecture du mémoire et corrections (par exemple l'ajout des consultants parmi les structures visées) ; vérification des informations sur l'école et sur mon encadreur.

Les limites constatées sont : des contenus inventés et quatre défauts bloquants dans le prototype de Google AI Studio, retirés ou corrigés ; des erreurs de l'agent (apostrophe non échappée, tests mal écrits, script Word qui a agi sur un autre de mes documents sans en modifier le contenu, prix minimal des sauvegardes retenu à tort) détectées et corrigées ; deux défauts de concurrence trouvés par les tests ajoutés après la prélecture ; des sources secondaires contradictoires sur Orange Money, non retenues.

J'assume la responsabilité du contenu remis et je peux expliquer les méthodes, choix et résultats présentés. Les usages ont été réalisés dans le respect des consignes applicables de l'établissement et de l'encadreur.

**Fait à Dakar, le** 23 décembre 2026

**Nom et signature :** Serigne Fallou SECK …………………………………

---saut
## Annexe B — Journal synthétique des usages de l'IA

Tableau: Journal synthétique des usages de l'IA
| Date et outil | Usage et élément concerné | Vérification et décision |
|---|---|---|
| Février–mars 2026 — Google AI Studio (Gemini) | Génération du prototype d'interface React (pages, styles, graphiques) — commit `19fc80e` | Génération d'une interface de gestion des paiements récurrents à partir d'une description du besoin ; seule la base visuelle a été conservée. Analyse ultérieure : 4 bugs bloquants et des contenus inventés (chiffres de clientèle, faux témoignage) — corrigés ou retirés |
| 31 oct. 2026 — Claude Code (Claude Opus 5.5) | Localisation du projet sur le poste, lancement, analyse de l'état réel du prototype | Constat vérifié par lecture du code et exécution dans un navigateur |
| 6 nov. 2026 — Claude Code | Correction de 4 bugs de la démo — commit `6a50292` | Parcours rejoué dans Chrome : 10/10 |
| 6 nov. 2026 — Claude Code (recherche web) | Étude des API Wave Checkout et Orange Money | Documentation officielle Wave consultée (checkout, webhook). Pour Orange Money, seules des sources secondaires et contradictoires ont été trouvées → intégration non réalisée, simulée |
| 6 nov. 2026 — Claude Code | Conception et écriture du backend (API, modèle de données, paiements, relances) — commit `551770b` | Tests de l'API : 22/22 ; une anomalie de conception détectée (A-05) et corrigée |
| 6 nov. 2026 — Claude Code | Branchement de l'interface sur l'API ; retrait des contenus trompeurs — commit `031b907` | Parcours de bout en bout : 21/21 ; vérification visuelle des captures |
| 6 nov. 2026 — Claude Code | Tests automatisés, Docker, pipeline CI/CD, diagrammes UML, sauvegardes — commit `0883ed9` | 40/40 tests ; 21/21 sur l'image de production ; restauration vérifiée |
| 6 nov. 2026 — Claude Code | Pagination des listes ; session révoquée si le compte disparaît (anomalie A-11) — commits `8697127`, `829bcb1` | Vérifié dans Chrome (page 2 : « 11–20 sur 29 ») ; 40/40 tests |
| 6 nov. 2026 — Claude Code | Fonctionnalités proposées par l'IA et **choisies par l'étudiant** : paiement en espèces, reçu PDF vérifiable par QR code, paiement en plusieurs fois (EF-14 à EF-16) | 48/48 tests (8 nouveaux), parcours dans Chrome sans erreur JavaScript, PDF contrôlé visuellement |
| 6 nov. 2026 — Claude Code | Corrections demandées par l'étudiant après analyse des limites : versements comptés à leur date (anomalie A-13), annulation d'un encaissement en espèces (EF-17) | 51/51 tests (3 nouveaux), vérification dans Chrome sur une copie de test, PDF contrôlé visuellement |
| 6 nov. 2026 — Claude Code | Rédaction de la documentation technique (`docs/`) | Reprise lors de la rédaction du mémoire : chiffres recoupés avec les preuves datées et les sources officielles |
| 16 nov. 2026 — Claude Code | Première version de la rédaction du mémoire à partir de la documentation du projet ; passages manquants signalés en surligné, tous complétés depuis | Relue par l'étudiant, qui a fourni ses informations (nom, encadreur, école, logo, outils de suivi) et corrigé le résumé |
| 19 nov. 2026 — Claude Code | Intégration de l'origine du projet (cas du vendeur IPTV, raconté par l'étudiant) et des informations sur l'école (site officiel, avis de l'ANAQ-Sup) | Informations fournies ou validées par l'étudiant ; avis ANAQ-Sup lu sur le document original |
| 6 déc. 2026 — Claude Code | Mise en forme des remerciements, de la dédicace, des acquis et des contributions personnelles à partir des indications de l'étudiant | Rédigé à la demande de l'étudiant, qui en assume le contenu |
| 6 déc. 2026 — Claude Code (recherche web) | Page de garde refaite sur le modèle de l'école ; chiffres BCEAO, comparaison des solutions, prix des fournisseurs et seuil de rentabilité ; mise en forme du recueil des besoins à partir des informations de l'étudiant | Chaque chiffre relevé sur la source officielle, avec la date de consultation ; sources inaccessibles (PayDunya) écartées plutôt que supposées ; choix (tarifs, année, absence de planning daté) confirmés par l'étudiant |
| 18 déc. 2026 — Claude Code | Vidéo de présentation de toutes les fonctionnalités, filmée sur une base de démonstration séparée | Vidéo visionnée ; données fictives seulement ; base temporaire supprimée ensuite |
| 20 déc. 2026 — Claude Code | Corrections demandées par la prélecture : envoi déclaré des relances avant suspension (R04), cas limites des versements (R05), T-31 contrôlé (R07), tests de concurrence (R08), restauration vérifiée (R09), pipeline CI/CD corrigé (R10), preuves et inventaire (R01) — commits `3213a83`, `b141253`, `03d0b97` | 66/66 tests, 3 exécutions ; parcours 21/21 ; 2 vrais défauts trouvés (A-14, A-15) et corrigés ; choix de conception (R04) fait par l'étudiant |

**Contrôles appliqués aux productions de l'IA :**

- vérification des types, tests automatisés et parcours complet dans un vrai navigateur ;
- faits techniques vérifiés sur la documentation officielle quand elle existe (Wave), ou signalés comme non confirmés (Orange Money) ;
- données uniquement fictives ;
- suppression de toutes les affirmations non démontrées.

Les informations du recueil des besoins (cas du vendeur IPTV) viennent de l'étudiant ; l'IA n'a fait que les mettre en forme.

---saut
## Annexe C — Matrice de traçabilité des exigences

Tableau: Matrice de traçabilité des exigences
| Exigence | Réalisation (composant) | Tests | Statut |
|---|---|---|---|
| EF-01 | `server/src/routes/auth.ts`, `services/auth.ts`, `hooks/useSession.tsx`, `pages/Auth.tsx` | T-01 à T-05 | Réussi |
| EF-02 | `routes/merchant.ts` (customers), `pages/Customers.tsx`, `components/CSVImportModal.tsx` | T-08, T-09 | Réussi |
| EF-03 | `routes/merchant.ts` (plans), `lib/schedule.ts`, `pages/Subscriptions.tsx` | T-10, T-11 | Réussi |
| EF-04 | `routes/pay.ts`, `pages/PaymentPage.tsx` | T-12 | Réussi |
| EF-05 | `services/payments.ts`, `payments/wave.ts`, `payments/simulator.ts`, `pages/SimulatorPage.tsx` | T-13, T-14 ; T-37 non exécuté | Réussi en simulation / Non exécuté Wave réel non vérifié |
| EF-06 | `services/payments.ts` (applyPaymentEvent), `routes/webhooks.ts` | T-15, T-59, T-60, T-63 | Réussi (simulation) |
| EF-07 | `services/reminders.ts`, `services/billing.ts`, `services/messages.ts`, `routes/merchant.ts` (messages ouverts / déclarés envoyés), `pages/NotificationsPage.tsx` | T-18 à T-20, T-54, T-56, T-57 | Réussi |
| EF-08 | `services/billing.ts`, `services/reminders.ts` (shouldSuspend), `jobs/queue.ts`, `routes/merchant.ts` (pause) | T-21 à T-23, T-54 à T-56, T-61 à T-63 | Réussi |
| EF-09 | `pages/Dashboard.tsx`, `routes/merchant.ts` (overview) | T-24 | Réussi |
| EF-10 | `services/audit.ts`, `pages/History.tsx` | T-25 | Réussi |
| EF-11 | `routes/admin.ts`, `pages/AdminPanel.tsx` | T-26 | Réussi |
| EF-12 | `routes/merchant.ts` (settings), `routes/auth.ts` (password), `pages/Settings.tsx` | T-27, T-28 | Réussi |
| EF-13 | `routes/insights.ts` | T-38 non exécuté | Non exécuté |
| EF-14 | `services/payments.ts` (recordCashPayment, settleInvoice), `pages/Payments.tsx` | T-41, T-42, T-43, T-49, T-60 | Réussi |
| EF-15 | `routes/receipts.ts`, `pages/ReceiptPage.tsx` | T-44, T-45, T-49, T-65 | Réussi |
| EF-16 | `services/payments.ts` (startCheckout), `pages/PaymentPage.tsx`, `pages/Subscriptions.tsx` | T-46 à T-49, T-58, T-59 | Réussi |
| EF-17 | `services/payments.ts` (cancelCashPayment), `routes/receipts.ts`, `pages/Payments.tsx` | T-50, T-51, T-53, T-61 | Réussi |
| ENF-SEC-01 | `services/auth.ts` | T-02, T-04, T-64 | Réussi |
| ENF-SEC-02 | `middlewares/auth.ts` (merchantIdOf), filtres des routes | T-06, T-07, T-42, T-51, T-57 | Réussi |
| ENF-SEC-03 | `payments/signature.ts`, `routes/webhooks.ts`, table `WebhookEvent` | T-16, T-17 | Réussi |
| ENF-SEC-04 | `lib/crypto.ts`, `config/env.ts`, `.gitignore` | T-27, T-29 | Réussi |
| ENF-SEC-05 | `express-rate-limit` dans `routes/auth.ts` et `routes/pay.ts` | T-30, T-31 | Réussi |
| ENF-PERF-01 | — | T-32 ; T-40 non exécuté | Réussi (prototype) |
| ENF-DISPO-01 | `/api/health`, `docker-compose.yml`, `scripts/` | T-33, T-34 | Réussi |
| ENF-ERGO-01 | Interface responsive | T-35 ; T-39 non exécuté | Réussi partiel |
| ENF-QUAL-01 | `tsc`, Vitest, e2e, `.github/workflows/ci.yml` | T-36 | Réussi |
| ENF-HON-01 | Retrait des contenus inventés (commit `031b907`) | revue manuelle | Réussi |

---saut
## Annexe D — Suivi des retours de prélecture

Le rapport de prélecture, daté du 16 décembre 2026, a été reçu le 20 décembre 2026. Il formule 15 réserves : R01, R04, R05, R07 et R10 prioritaires (P1), les autres de précision (P2). Les pages citées sont celles de la présente version. Les preuves sont dans le dépôt (`docs/preuves/2026-12-20/`, inventaire dans `docs/preuves/README.md`).

Tableau: Suivi des réserves de la prélecture
| Réserve | Correction apportée | Emplacement | Preuve et statut |
|---|---|---|---|
| R01 (P1) Résultats reproductibles | Dépôt publié avec l'étiquette `memoire-final` ; inventaire des preuves (cas, fichier, date, commande, environnement, version) ; guide d'installation sans adresse fictive | §§ 3.5, 6.5, 7.1 ; annexe F | `docs/preuves/README.md` — dépôt public https://github.com/fadilops44/fayeeku |
| R02 (P2) Décomptes des tests | Trois ensembles distingués (65 cas de recette, 66 tests automatisés, 21 assertions de parcours) ; « reliée » distinguée de « vérifiée » ; EF-05 vérifiée en simulation seulement | §§ 2.6, 2.7, 7.2, 7.7 ; résumés | Traité |
| R03 (P2) Validation du besoin | Synthèse de l'échange avec le vendeur IPTV (périodes connues, dates exactes non consignées) ; limite du cas unique maintenue ; périmètre en quatre colonnes (réalisé, écrit non testé, simulé, hors périmètre), statut exact d'EF-13 | §§ 2.1, 2.2, 2.6 | Traité ; enquête auprès des autres secteurs toujours à mener |
| R04 (P1) Information avant suspension | Code modifié : message préparé, ouvert, envoi déclaré ; suspension seulement 24 h après une relance de retard déclarée envoyée ; garantie reformulée (envoi déclaré, pas lecture) | §§ 4.2.2, 4.2.3, 6.5 ; diagrammes d'états et de séquence | T-21, T-54 à T-56 réussis ; commit `3213a83` |
| R05 (P1) Cas limites des versements | Règles précisées : reste sous le minimum payable, trop-perçu, doublon d'événement distinct d'un double paiement, annulation après réactivation | § 4.2.2 (RM-07 à RM-09) | T-58 à T-61 réussis |
| R06 (P2) Reçu et données publiques | Nom réduit au prénom et à l'initiale sur la page **et** le PDF ; figure refaite (espèces fictives) ; portée de la page de vérification ; QR code depuis un second appareil documenté | § 6.4 ; annexe G | T-65 ; capture du 20 déc. |
| R07 (P1) Résultat de T-31 | Essai refait dans des conditions contrôlées (compteur vide, une adresse) ; test d'intégration ajouté ; limites (redémarrage, adresse partagée, proxy) | §§ 7.3, 7.4 | 60 × 200 puis 10 × 429 ; journal horodaté |
| R08 (P2) Défaillances | Tests de cycles simultanés, notification tardive, renouvellements de session simultanés, cloisonnement des messages ; deux défauts trouvés et corrigés | §§ 7.6, 7.7 | T-57, T-59, T-62 à T-64 ; A-14, A-15 |
| R09 (P2) Restauration et risques acceptés | Comparaison du contenu (empreintes, montants, relations) ; clé de chiffrement conservée à part ; 14 jours, 7 copies et 24 h reliés ; failles restantes identifiées | §§ 4.5, 7.5, 8.3 | 19 contrôles identiques ; audit du 20 déc. |
| R10 (P1) Livraison | Pipeline corrigé : échecs explicites, image testée avant publication, SSH vérifié et erreurs propagées ; serveur créé par Terraform et configuré par Ansible ; déploiement par étiquette de version, vérifié depuis Internet | §§ 8.1 à 8.4 ; annexe H | Exécution n° 50650306908 réussie le 20 déc. ; préproduction en ligne : v1.0.0 déployée le 23 déc. (exécution n° 51337486298) |
| R11 (P2) Cible d'exploitation et QR code | Préproduction et proxy (Caddy) retenus ; limite du contrôle de santé ; numéro de test avec accord ; vidéo de secours | §§ 8.1, 8.3 ; annexe G | Vidéo du 18 déc. |
| R12 (P2) Pipeline agentique | Autorisations réelles et limites ; trace d'un cycle complet ; cas d'évaluation définis à l'avance (dont un non exécuté) ; origine des anomalies ; protocole de vérification humaine | § 8.5 | `docs/pipeline-agentique.md` ; trois vérifications manuelles faites par l'étudiant le 22 déc. 2026, toutes conformes (tableau ci-dessous) |
| R13 (P2) Déclaration et identifiants | Déclaration datée et signée ; modèle vérifié sur les commits ; versions relevées par commande | Annexes A et B | `versions.txt` |
| R14 (P2) Budget | Prix des sauvegardes corrigé (20 % du serveur au lieu du prix minimal) ; nature de chaque dépense nulle ; synthèse de la première année (182 884 FCFA) ; seuil de couverture des charges : 4 abonnés Basic | Chapitre 5 | Prix revérifiés le 20 déc. |
| R15 (P2) Sources et mise en page | « Présenté par » sur la couverture ; préambule sur une page ; diagrammes agrandis ; tableau de l'annexe E sur toute la largeur avec en-têtes répétés ; sommaire mis à jour ; références ajoutées ; rappels du canevas retirés | Ensemble du document | Traité |

**Vérifications manuelles faites par l'étudiant, sans l'agent (R12)**

Tableau: Vérifications humaines indépendantes
| Point vérifié | Méthode | Résultat |
|---|---|---|
| Calcul du reste à payer | Échéance de 25 000 FCFA, versement de 10 000 puis de 15 000 en espèces : calcul à la main, comparé à l'interface | Fait à la main le 22 déc. 2026 : reste à payer 0 FCFA, échéance soldée. Même résultat que le logiciel |
| Règle de suspension | Échéance le 17 à 9 h, relance de retard déclarée envoyée le 19 à 10 h : date de suspension calculée à la main avec RM-04 | Fait à la main le 22 déc. 2026 : J+3 = 20 déc. à 9 h ; relance + 24 h = 20 déc. à 10 h ; suspension possible le 20 déc. à 10 h (la plus tardive). Même résultat que la règle codée |
| Sortie sensible | Lecture d'un reçu public et de son PDF : prénom et initiale seulement, aucun numéro de téléphone | Fait le 22 déc. 2026 : page du reçu « Ibrahima F. », pas de numéro ; PDF « Reçu de Ibrahima F. », pas de numéro. Conforme |

---paysage
## Annexe E — Plan de tests détaillé

Les cas T-01 à T-53 ont été exécutés le 6 novembre 2026, et les cas T-54 à T-65 ainsi que la reprise de T-21, T-31 et T-33 le 20 décembre 2026, sauf T-37 à T-40, qui n'ont pas été exécutés. Les preuves sont dans les dossiers `docs/preuves/2026-11-06/` et `docs/preuves/2026-12-20/` du dépôt.

Tableau: Plan de tests détaillé (T-01 à T-65)
| Id test | Exigence | Préconditions | Étapes | Résultat attendu | Résultat observé | Statut | Preuve |
|---|---|---|---|---|---|---|---|
| T-01 | EF-01 | Compte démo existant | Connexion avec un mauvais mot de passe | Refus, message générique | « Email ou mot de passe incorrect » | Réussi | e2e, intégration |
| T-02 | EF-01, ENF-SEC-01 | Compte créé | Inscription, renouvellement de session, réutilisation de l'ancien jeton | Rotation ; réutilisation → toutes les sessions coupées | 200 puis 401 sur l'ancien et le nouveau jeton | Réussi | intégration |
| T-03 | EF-01 | Connecté | Recharger la page ; se déconnecter puis recharger | Session gardée ; puis plus de session | Conforme | Réussi | e2e |
| T-04 | ENF-SEC-01 | — | Lire le mot de passe en base | Haché bcrypt | Empreinte `$2…` | Réussi | intégration |
| T-05 | EF-01 | — | Inscription avec email existant / mot de passe de 5 caractères | 409 / 400 avec le champ en cause | Conforme | Réussi | intégration |
| T-06 | ENF-SEC-02 | 2 marchands | B lit, modifie, ou inscrit un membre de A | Rien de visible, 404 / 400 | Conforme | Réussi | intégration |
| T-07 | ENF-SEC-02 | — | Appel sans jeton ; marchand sur route admin | 401 ; 403 | Conforme | Réussi | intégration |
| T-08 | EF-02 | Connecté | Ajouter un membre depuis l'interface | Membre listé | Conforme | Réussi | e2e |
| T-09 | EF-02 | Connecté | Import de 2 membres, puis d'un fichier invalide | 2 importés ; refus sans rien importer | Conforme | Réussi | intégration |
| T-10 | EF-03 | Membre existant | Créer un plan sans membre, puis avec | Refus ; puis lien personnel affiché | Conforme | Réussi | e2e (capture 02) |
| T-11 | EF-03 | — | Calcul des dates (fin de mois, bissextile, trimestriel, annuel, personnalisé, unique, date de fin) | Dates exactes | 6 cas conformes | Réussi | unitaire |
| T-12 | EF-04 | Plan créé | Ouvrir le lien public | Montant, prénom ; ni téléphone ni email | Conforme | Réussi | e2e (capture 03), intégration |
| T-13 | EF-05 | Lien ouvert | Choisir Wave, payer, valider dans le simulateur | Redirection, retour, « Terminé » | Conforme | Réussi | e2e (captures 04, 05) |
| T-14 | EF-05 | Lien ouvert | Deux clics sur « Payer » | Une seule session | Même transaction | Réussi | intégration |
| T-15 | EF-06 | Paiement validé | Observer l'écran du marchand sans recharger | « Payé » + notification + reçu préparé | Visible en moins de 20 s | Réussi | e2e (capture 06), intégration |
| T-16 | ENF-SEC-03 | Session ouverte | Notification avec mauvais secret, montant faux, autre fournisseur, rejouée | 401 ; refusée ; refusée ; appliquée une fois | Conforme | Réussi | intégration |
| T-17 | ENF-SEC-03 | — | Signature : valide, corps modifié, autre secret, > 5 min, rotation, en-tête invalide | Accepté / refusé selon le cas | 6 cas conformes | Réussi | unitaire |
| T-18 | EF-07 | Échéance à venir | Enchaînement des étapes, pas de doublon, rattrapage après interruption | J-2 … RELANCE_3 une seule fois ; une seule relance après interruption | Conforme | Réussi | unitaire |
| T-19 | EF-07 | Données démo | Ouvrir « Relances » | Messages prêts avec bouton WhatsApp | Conforme | Réussi | e2e (capture 07) |
| T-20 | EF-07 | — | Numéros 77…, +221…, 00221… | `221XXXXXXXXX` dans le lien wa.me | Conforme | Réussi | unitaire |
| T-21 | EF-08 | Échéance due | Cycles à J+1 h, J+49 h, J+60 h, J+74 h et J+20 sans envoi déclaré ; envoi déclaré à J+20 ; cycles 23 h puis 25 h après ; paiement | Aucune suspension tant que rien n'est déclaré envoyé ; pas avant 24 h ; suspension ; réactivation | Conforme (repris le 20 déc. après la règle R04) | Réussi | intégration |
| T-22 | EF-08 | Plan en pause 3 mois | Réactiver | Aucune échéance pour la période de pause | Prochaine échéance ≥ aujourd'hui | Réussi | intégration |
| T-23 | EF-08 | — | Cycle exécuté deux fois de suite | Rien créé en double | 0 échéance, 0 relance la 2ᵉ fois | Réussi | intégration, API |
| T-24 | EF-09 | Données démo | Ouvrir le tableau de bord | Retards détectés, chiffres calculés | « 4 échéances en retard », 100 000 FCFA | Réussi | e2e (capture 01) |
| T-25 | EF-10 | Paiement effectué | Ouvrir l'historique | Paiement tracé | « Paiement reçu » dans le journal | Réussi | e2e (capture 09) |
| T-26 | EF-11 | Compte admin | Console : marchands, cycle | Liste réelle ; rapport du cycle | Conforme | Réussi | e2e (capture 08) |
| T-27 | EF-12, ENF-SEC-04 | Connecté | Enregistrer des clés Wave | Chiffrées en base, jamais renvoyées | Conforme | Réussi | intégration |
| T-28 | EF-12 | Connecté | Changer de mot de passe | Ancien exigé ; seul le nouveau fonctionne | Conforme | Réussi | intégration |
| T-29 | ENF-SEC-04 | — | Chiffrement : aller-retour, vecteur aléatoire, altération | Déchiffré ; chiffrés différents ; altération détectée | Conforme | Réussi | unitaire |
| T-30 | ENF-SEC-05 | — | 5 connexions réussies puis 12 échecs | Les réussites ne comptent pas ; 429 après 10 échecs | Conforme | Réussi | intégration |
| T-31 | ENF-SEC-05 | Serveur redémarré (compteur vide), une seule adresse, aucun autre trafic | 70 requêtes séquentielles sur la page publique en 0,24 s | Requêtes 1 à 60 acceptées, 61 à 70 refusées (429) | 60 × 200 puis 10 × 429, première 429 à la 61ᵉ ; même résultat en test d'intégration avec une adresse neuve | Réussi | journal horodaté, intégration |
| T-32 | ENF-PERF-01 | Image de production | 200 requêtes par point d'accès, dont la moitié par lots de 10 | p95 < 200 ms | p95 max 122 ms (tableau de bord, concurrence 10) | Réussi | performance.txt |
| T-33 | ENF-DISPO-01 | Base démo après le parcours | Sauvegarde, restauration dans une autre base, comparaison | Contenu identique, pas seulement le nombre de lignes | Empreinte identique pour les 13 tables, mêmes montants et statuts, 0 incohérence, 0 orphelin, mêmes contraintes et index ; 0,43 s | Réussi | restauration.txt |
| T-34 | ENF-DISPO-01 | Image construite | Démarrer le conteneur | Migrations appliquées, santé « healthy » | Conforme | Réussi | § 7 |
| T-35 | ENF-ERGO-01 | — | Page de paiement et accueil à 390 px | Pas de défilement horizontal | Largeur du contenu = 390 px | Réussi | captures mobiles |
| T-36 | ENF-QUAL-01 | — | Parcours complet | Aucune erreur JavaScript | 0 erreur | Réussi | e2e |
| T-37 | EF-05 | Compte Wave Business + clé d'API | Paiement réel par Wave | Session Wave, webhook réel | — | Non exécuté | Non exécuté : pas de compte marchand Wave |
| T-38 | EF-13 | Clé Gemini | Analyse IA du tableau de bord | Texte cohérent, sans chiffre inventé | — | Non exécuté | Non exécuté : pas de clé configurée pour les tests |
| T-39 | ENF-ERGO-01 | — | Audit d'accessibilité (lecteur d'écran, contrastes) | — | — | Non exécuté | Non exécuté |
| T-40 | ENF-PERF-01 | — | Charge à grande échelle (milliers de marchands) | — | — | Non exécuté | Non exécuté : mesure limitée au jeu de démonstration |
| T-41 | EF-14 | Échéance de 10 000 FCFA | Encaisser 10 001, puis 4 000, puis 6 000, puis 1 | 400 ; partiel (reste 6 000, échéance à payer) ; soldée ; 404 | Conforme ; 2 reçus préparés, 2 lignes d'audit, saisie attribuée | Réussi | intégration |
| T-42 | EF-14, ENF-SEC-02 | Deux marchands | B encaisse l'échéance de A | Refus, rien n'est enregistré | 404, montant payé inchangé | Réussi | intégration |
| T-43 | EF-14, EF-08 | Inscription suspendue | Encaisser l'impayé en espèces | Inscription réactivée | ACTIVE | Réussi | intégration |
| T-44 | EF-15 | Paiement simulé réussi | Lire le reçu public, télécharger le PDF, tester un faux jeton | Reçu sans téléphone, mention simulé ; PDF valide ; faux jeton refusé | Conforme (`%PDF-`, 404) ; lien du reçu présent dans le message WhatsApp | Réussi | intégration, rendu PDF vérifié visuellement |
| T-45 | EF-15 | Tentative en attente | Lire la transaction | Pas de reçu tant que le paiement n'a pas réussi | `receiptToken` vide | Réussi | intégration |
| T-46 | EF-16 | Plan de 25 000 FCFA « en plusieurs fois » | Payer 500, 30 000, puis 10 000 et le reste | 400, 400, puis partiel et soldé ; relance sur 15 000 | Conforme | Réussi | intégration |
| T-47 | EF-16 | Plan sans l'option | Payer 10 000 sur 25 000 | Refus explicite | 400 « Ce paiement doit être réglé en une seule fois. » | Réussi | intégration |
| T-48 | EF-16, EF-08 | Inscription suspendue, option active | Verser une partie, puis le reste | Reste suspendue après le versement partiel, réactivée une fois soldée | Conforme | Réussi | intégration |
| T-49 | EF-14, EF-15, EF-16 | Compte démo | Interface : ligne « Partiel », fenêtre « Encaisser » avec montant excessif, page de paiement, page du reçu, faux reçu | Affichages corrects, message d'erreur, « Reçu introuvable » | Conforme, 0 erreur JavaScript | Réussi | captures |
| T-50 | EF-17 | Échéance de 5 000 soldée en espèces, reçu WhatsApp en attente | Annuler sans motif, puis avec motif, puis une seconde fois ; ré-encaisser | 400 « Motif requis » ; échéance à payer (versé 0), reçu « annulé » (page et PDF), message en attente retiré, audit ; 400 ; 201 | Conforme | Réussi | intégration |
| T-51 | EF-17, ENF-SEC-02 | Paiement Wave réussi ; espèces d'un autre marchand | Annuler le paiement Wave ; annuler les espèces depuis le compte B | 400 (remboursement par l'opérateur) ; 404, paiement intact | Conforme | Réussi | intégration |
| T-52 | EF-09, EF-11 | 4 000 Wave (partiel) + 1 000 et 3 000 en espèces, 3 000 annulés | Console d'administration | Volume 5 000 ; commission 1,5 % sur les 4 000 Wave seulement | Conforme | Réussi | intégration |
| T-53 | EF-09, EF-17 | Démo dans la base de test (copie, pas la base de l'étudiant) | Interface : « Reçus » → « Annuler » sans motif, puis avec motif ; tableau de bord ; historique ; reçu | Motif exigé ; échéance « En retard » ; « Encaissé ce mois » 135 000 → 110 000 ; « Encaissement annulé » dans l'historique ; « Reçu annulé » | Conforme, 0 erreur JavaScript | Réussi | captures |
| T-54 | EF-07, EF-08 | Relances préparées | Ouvrir la dernière relance dans WhatsApp sans confirmer l'envoi ; cycle à J+30 | Aucune suspension ; message « ouvert », pas « envoyé » | Conforme | Réussi | intégration |
| T-55 | EF-08 | Rappel J-1 préparé | Déclarer le J-1 envoyé ; cycles jusqu'à J+30 | Un rappel d'avant l'échéance ne permet pas la suspension | Conforme | Réussi | intégration, unitaire |
| T-56 | EF-07, EF-08 | Cycle arrêté 10 jours | Reprise à J+10 ; envoi déclaré ; cycles 23 h puis 25 h après | Une seule relance préparée ; suspension seulement 24 h après l'envoi déclaré | Conforme | Réussi | intégration |
| T-57 | EF-07, ENF-SEC-02 | Deux marchands | B ouvre ou déclare envoyé un message de A | 404, message inchangé | Conforme | Réussi | intégration |
| T-58 | EF-16 | Échéance de 10 500, option active | Verser 10 000, puis payer le reste sans montant | Reste de 500 payable en entier malgré le minimum de 1 000 ; échéance soldée | Conforme | Réussi | intégration |
| T-59 | EF-06, EF-16 | Deux sessions (Wave 4 000, Orange Money 6 000) | Deux notifications signées envoyées en même temps | Aucun montant perdu : versé 10 000, échéance payée | Conforme | Réussi | intégration |
| T-60 | EF-06, EF-14 | Session Wave ouverte | Solde encaissé en espèces, puis notification Wave, puis la même notification rejouée | Deux paiements réels comptés une fois chacun ; doublon ignoré ; « Trop-perçu » signalé | Versé 10 000 pour 5 000 dû, 2 paiements, 1 alerte | Réussi | intégration |
| T-61 | EF-17, EF-08 | Inscription suspendue puis réactivée par des espèces | Annuler l'encaissement ; cycle suivant | Échéance de nouveau à payer ; inscription de nouveau suspendue (relance déclarée depuis plus de 24 h) | Conforme | Réussi | intégration |
| T-62 | EF-08 | Échéance due | Deux cycles lancés au même instant, à J+7 h puis à la date de suspension | Une seule relance, une seule suspension | Conforme après correction de l'anomalie A-14 | Réussi | intégration |
| T-63 | EF-06, EF-08 | Paiement validé chez le fournisseur avant la suspension | Notification reçue après la suspension | Échéance payée, inscription réactivée | Conforme | Réussi | intégration |
| T-64 | ENF-SEC-01 | Session ouverte | Deux renouvellements simultanés avec le même cookie | Une seule nouvelle session (200 + 401) | Conforme après correction de l'anomalie A-15 | Réussi | intégration |
| T-65 | EF-15 | Membre « Ndèye Fatou Diop » | Nom sur la page publique du reçu et sur le PDF | Prénom et initiale seulement (« Ndèye D. ») | Conforme | Réussi | unitaire, intégration |

---portrait
## Annexe F — Guide d'installation et de démarrage

Ce guide permet de lancer Fayeeku de zéro sur un poste macOS, Linux ou Windows (WSL2). La version complète est dans le dépôt (`docs/guide-installation.md`).

Tableau: Prérequis
| Logiciel | Version testée | Vérification |
|---|---|---|
| Node.js | 22 ou 24 | `node -v` |
| npm | 10 ou 11 | `npm -v` |
| Docker Desktop (ou Docker Engine + Compose) | 29 | `docker compose version` |
| Git | 2.x | `git --version` |
| Google Chrome | récent | seulement pour les tests de bout en bout et l'export des diagrammes |

Les ports utilisés sur le poste sont les suivants :

- **3010** : interface ;
- **4100** : API ;
- **5434** : PostgreSQL ;
- **6381** : Redis.

Installation en développement :

```
git clone https://github.com/fadilops44/fayeeku.git fayeeku && cd fayeeku
npm install
cp .env.example .env          # puis générer les trois secrets indiqués dans le fichier
docker compose up -d db redis
npx prisma migrate deploy
npm run db:seed               # données de démonstration fictives (efface la base configurée)
npm run dev                   # http://127.0.0.1:3010
```

Tableau: Commandes utiles
| Commande | Rôle |
|---|---|
| `npm run dev` | API (port 4100, rechargement automatique) + interface (port 3010) |
| `npm run lint` | Vérification des types TypeScript |
| `npm test` | Tests unitaires et d'intégration (base `fayeeku_test` créée automatiquement) |
| `node --env-file=.env tests/e2e/parcours.mjs` | Parcours complet dans Chrome (application lancée, données de démo chargées) |
| `node --env-file=.env tests/perf/latence.mjs http://127.0.0.1:4100` | Mesure des temps de réponse |
| `npm run build` | Construction de l'interface (dossier `dist`) |
| `npm run db:seed` | Réinitialise les données de démonstration |
| `npx prisma studio` | Explorateur de la base dans le navigateur |
| `scripts/backup.sh` / `scripts/restore.sh` | Sauvegarde / restauration de la base |
| `node docs/uml/render.mjs` | Régénère les images des diagrammes UML |

---saut
## Annexe G — Scénario de démonstration

Durée visée : 8 à 10 minutes. Chaque étape est reliée à une exigence. **Solution de secours :** captures datées du dossier `docs/preuves/` et vidéo du même scénario, à enregistrer avant la soutenance.

Tableau: Déroulé de la démonstration
| # | Action | Ce qu'on montre | Exigence |
|---|---|---|---|
| 1 | Page d'accueil | Le problème (paiements oubliés, relances manuelles) et la promesse | — |
| 2 | Connexion marchand (compte démo) | Session réelle ; un mauvais mot de passe est refusé | EF-01 |
| 3 | Tableau de bord | « 4 échéances en retard », chiffres calculés sur les données | EF-09 |
| 4 | Membres → ajouter un membre avec un **numéro de test** (téléphone d'un proche qui a donné son accord, non conservé dans le dépôt ni dans les preuves) | Validation des champs | EF-02 |
| 5 | Abonnements → nouveau plan, choisir ce membre | Un lien personnel par membre, message WhatsApp prérempli | EF-03 |
| 6 | Cliquer « WhatsApp » pour ce membre | Le message s'ouvre dans WhatsApp, prêt à envoyer | EF-07 |
| 7 | Fenêtre « membre » : ouvrir le lien | Montant, motif, aucune donnée personnelle ; « Mode démonstration » signalé | EF-04 |
| 8 | Payer par Wave → simulateur → « Valider » | Redirection, notification signée, retour « Terminé » | EF-05 |
| 9 | Fenêtre marchand : Paiements | La ligne passe à « Payé » sans recharger ; notification « Paiement reçu » | EF-06 |
| 10 | Relances → « Envoyer sur WhatsApp » puis « J'ai envoyé le message » | Messages préparés ; ouvert ≠ envoyé ; seule une relance déclarée envoyée autorise la suspension 24 h plus tard | EF-07, RM-04 |
| 11 | Paiements → ligne « Partiel » (versé 10 000 sur 25 000) → « Encaisser » → 15 000 en espèces | Le guichet existe encore : l'échéance passe à « Payé », reçu prêt à envoyer sur WhatsApp | EF-14 |
| 12 | « Voir le reçu » → « Télécharger le reçu (PDF) » → **scanner le QR code avec un téléphone** | Le téléphone affiche « Reçu authentique » ; modifier une lettre de l'adresse → « Reçu introuvable » | EF-15 |
| 13 | Fenêtre « membre » : lien d'un membre du plan mensuel, saisir 5 000 au lieu du total | Paiement en plusieurs fois ; le reste à payer s'affiche après le paiement | EF-16 |
| 14 | Historique | Toute l'opération est tracée, y compris qui a saisi les espèces | EF-10 |
| 14 b | (option) Paiements → « Reçus » → « Annuler » un encaissement en espèces, avec un motif | Erreur de saisie corrigée sans rien effacer : reçu « annulé », ligne « Encaissement annulé » dans l'historique | EF-17 |
| 15 | Déconnexion → connexion admin → Système | Exécuter le cycle à une date **future (J+5)** : relances puis suspensions | EF-08, EF-11 |
| 16 | (option) Terminal : `npm test` | 66 tests en une vingtaine de secondes | ENF-QUAL-01 |

---saut
## Annexe H — Configuration du pipeline CI/CD

Fichier `.github/workflows/ci.yml` du dépôt. Les secrets sont lus depuis les secrets GitHub et n'apparaissent pas dans le fichier. Le mot de passe de la base de test, éphémère, est masqué ici.

```
# Pipeline d'intégration et de livraison continues de Fayeeku
#
#  1. qualite   : types, tests unitaires et d'intégration (PostgreSQL réel), construction, audit
#  2. e2e       : application démarrée + parcours complet dans Chrome
#  3. image     : construction de l'image Docker, démarrage de CETTE image et parcours complet
#                 contre elle, puis publication sur GHCR (main et étiquettes de version)
#  4. deploiement : uniquement pour une étiquette v*.*.* posée sur main : mise en ligne automatique
#                 sur la préproduction AWS (environnement « preprod »), puis vérifications depuis
#                 Internet. Serveur créé par Terraform, configuré par Ansible (docs/deploiement-aws.md).
#                 Une future production utiliserait l'environnement « production » (approbation).
#
# Un échec à n'importe quelle étape bloque les suivantes.

name: CI

on:
  push:
    branches: [main, develop]
    # Une étiquette de version (v1.0.0, v1.2.3…) déclenche la mise en ligne ; un simple push ne déploie pas
    tags: ['v*.*.*']
  pull_request:
  workflow_dispatch:

permissions:
  contents: read

env:
  NODE_VERSION: '22'

jobs:
  qualite:
    name: Qualité et tests
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_USER: fayeeku
          POSTGRES_PASSWORD: ******
          POSTGRES_DB: fayeeku
        ports: ['5432:5432']
        options: >-
          --health-cmd "pg_isready -U fayeeku" --health-interval 5s --health-timeout 3s --health-retries 10
    env:
      DATABASE_URL: postgresql://fayeeku:fayeeku_ci@localhost:5432/fayeeku
      TEST_DATABASE_URL: postgresql://fayeeku:fayeeku_ci@localhost:5432/fayeeku_test
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: npm
      - run: npm ci
      - run: npx prisma generate
      - name: Vérification des types
        run: npm run lint
      - name: Tests unitaires et d'intégration
        run: npm test
      - name: Construction de l'interface
        run: npm run build
      # Bloquant pour les failles critiques. Les failles élevées restantes sont des risques acceptés
      # et documentés (docs/dossier-technique.md, § Sécurité) : elles sont affichées sans bloquer.
      - name: Audit des dépendances
        run: |
          npm audit --omit=dev --audit-level=critical
          npm audit --omit=dev --audit-level=high || echo "::warning::Failles élevées connues, voir le dossier technique"

  e2e:
    name: Parcours de bout en bout
    needs: qualite
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_USER: fayeeku
          POSTGRES_PASSWORD: ******
          POSTGRES_DB: fayeeku
        ports: ['5432:5432']
        options: >-
          --health-cmd "pg_isready -U fayeeku" --health-interval 5s --health-timeout 3s --health-retries 10
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: npm
      - run: npm ci
      - name: Configuration de test (secrets générés pour ce job)
        run: |
          cp .env.example .env
          sed -i "s|^DATABASE_URL=.*|DATABASE_URL=postgresql://fayeeku:fayeeku_ci@localhost:5432/fayeeku|" .env
          sed -i "s|^REDIS_URL=.*|REDIS_URL=|" .env
          sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -base64 48 | tr -d '\n')|" .env
          sed -i "s|^APP_ENCRYPTION_KEY=.*|APP_ENCRYPTION_KEY=$(openssl rand -base64 32 | tr -d '\n')|" .env
          sed -i "s|^SIMULATOR_WEBHOOK_SECRET=.*|SIMULATOR_WEBHOOK_SECRET=sim_$(openssl rand -hex 24)|" .env
      - run: npx prisma migrate deploy
      - run: npm run db:seed
      - name: Démarrage de l'application
        run: |
          npm run dev > app.log 2>&1 &
          for i in $(seq 1 60); do curl -sf http://127.0.0.1:3010/api/health && exit 0; sleep 1; done
          echo "::error::L'application n'a pas répondu en 60 s"; cat app.log; exit 1
      - name: Parcours complet dans Chrome
        run: node --env-file=.env tests/e2e/parcours.mjs e2e-captures
        env:
          CHROME_PATH: /usr/bin/google-chrome
      - name: Captures et journal
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: e2e-${{ github.sha }}
          path: |
            e2e-captures
            app.log

  image:
    name: Image Docker testée puis publiée
    needs: [qualite, e2e]
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_USER: fayeeku
          POSTGRES_PASSWORD: ******
          POSTGRES_DB: fayeeku
        ports: ['5432:5432']
        options: >-
          --health-cmd "pg_isready -U fayeeku" --health-interval 5s --health-timeout 3s --health-retries 10
    env:
      IMAGE: ghcr.io/${{ github.repository }}:${{ github.sha }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: npm
      - name: Construction de l'image
        # Version affichée par /api/health : l'étiquette (v1.2.3) pour une version, sinon le commit
        run: docker build --build-arg APP_VERSION=${{ github.ref_type == 'tag' && github.ref_name || github.sha }} -t "${IMAGE,,}" .
      - name: Configuration de test (secrets générés pour ce job)
        run: |
          cp .env.example .env
          sed -i "s|^DATABASE_URL=.*|DATABASE_URL=postgresql://fayeeku:fayeeku_ci@127.0.0.1:5432/fayeeku|" .env
          sed -i "s|^REDIS_URL=.*|REDIS_URL=|" .env
          sed -i "s|^APP_URL=.*|APP_URL=http://127.0.0.1:4100|" .env
          sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -base64 48 | tr -d '\n')|" .env
          sed -i "s|^APP_ENCRYPTION_KEY=.*|APP_ENCRYPTION_KEY=$(openssl rand -base64 32 | tr -d '\n')|" .env
          sed -i "s|^SIMULATOR_WEBHOOK_SECRET=.*|SIMULATOR_WEBHOOK_SECRET=sim_$(openssl rand -hex 24)|" .env
      - name: Démarrage de l'image construite (elle applique elle-même les migrations)
        run: |
          docker run -d --name fayeeku_app --network host --env-file .env -e NODE_ENV=production -e API_PORT=4100 "${IMAGE,,}"
          for i in $(seq 1 90); do curl -sf http://127.0.0.1:4100/api/health && break; sleep 1; done
          curl -sf http://127.0.0.1:4100/api/health || { echo "::error::L'image n'a pas démarré"; docker logs fayeeku_app; exit 1; }
      - name: Données de démonstration
        run: npm ci && npm run db:seed
      - name: Parcours complet contre l'image
        run: node --env-file=.env tests/e2e/parcours.mjs image-captures
        env:
          E2E_BASE_URL: http://127.0.0.1:4100
          CHROME_PATH: /usr/bin/google-chrome
      - name: Captures et journal de l'image
        if: always()
        run: docker logs fayeeku_app > image.log 2>&1 || true
      - if: always()
        uses: actions/upload-artifact@v4
        with:
          name: image-${{ github.sha }}
          path: |
            image-captures
            image.log
      - name: Publication sur GHCR (main et versions étiquetées), avec l'empreinte (digest) publiée
        if: github.ref == 'refs/heads/main' || startsWith(github.ref, 'refs/tags/v')
        run: |
          echo "${{ secrets.GITHUB_TOKEN }}" | docker login ghcr.io -u ${{ github.actor }} --password-stdin
          docker push "${IMAGE,,}"
          if [ "$GITHUB_REF_TYPE" = tag ]; then
            docker tag "${IMAGE,,}" "ghcr.io/${GITHUB_REPOSITORY,,}:${GITHUB_REF_NAME}"
            docker push "ghcr.io/${GITHUB_REPOSITORY,,}:${GITHUB_REF_NAME}"
            echo "Version publiée : ${GITHUB_REF_NAME} (commit ${GITHUB_SHA})" | tee -a "$GITHUB_STEP_SUMMARY"
          fi
          echo "Empreinte : $(docker inspect --format='{{index .RepoDigests 0}}' "${IMAGE,,}")" | tee -a "$GITHUB_STEP_SUMMARY"

  deploiement:
    name: Déploiement de la version en préproduction
    needs: image
    # Seulement pour une étiquette de version (v1.2.3), et si DEPLOY_ENABLED=true (serveur AWS créé par
    # Terraform, configuré par Ansible). Un push ordinaire est testé mais jamais déployé.
    if: startsWith(github.ref, 'refs/tags/v') && vars.DEPLOY_ENABLED == 'true'
    runs-on: ubuntu-latest
    # Préproduction : déploiement automatique dès que la version est testée. Une future production utiliserait
    # l'environnement GitHub « production », qui exige une approbation humaine.
    concurrency: { group: deploiement-preprod, cancel-in-progress: false }
    environment:
      name: preprod
      url: ${{ vars.PROD_URL }}
    steps:
      # Prérequis sur le serveur (docs/deploiement.md) : utilisateur « deploy » membre du groupe docker,
      # dossier /opt/fayeeku contenant docker-compose.yml et .env (jamais dans le dépôt),
      # accès en lecture à GHCR si le paquet est privé (docker login fait une fois sur le serveur).
      # Refuse une étiquette posée sur un commit qui n'est pas dans main (branche non relue, essai local…)
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - name: Contrôle — la version étiquetée appartient à main
        run: |
          git fetch origin main
          git merge-base --is-ancestor "$GITHUB_SHA" origin/main \
            || { echo "::error::L'étiquette ${GITHUB_REF_NAME} ne pointe pas sur un commit de main"; exit 1; }
          echo "Version ${GITHUB_REF_NAME} = commit ${GITHUB_SHA}, présent dans main" | tee -a "$GITHUB_STEP_SUMMARY"

      - name: Déploiement de la version ${{ github.ref_name }} sur le serveur
        env:
          SSH_HOST: ${{ secrets.PROD_SSH_HOST }}
          SSH_KEY: ${{ secrets.PROD_SSH_KEY }}
          SSH_KNOWN_HOSTS: ${{ secrets.PROD_SSH_KNOWN_HOSTS }}
        run: |
          set -euo pipefail
          install -m 700 -d ~/.ssh
          echo "$SSH_KNOWN_HOSTS" > ~/.ssh/known_hosts
          install -m 600 /dev/null key && echo "$SSH_KEY" > key
          trap 'rm -f key' EXIT
          IMAGE="ghcr.io/${GITHUB_REPOSITORY,,}:${GITHUB_REF_NAME}"
          ssh -i key -o StrictHostKeyChecking=yes deploy@"$SSH_HOST" bash -s -- "$IMAGE" <<'DEPLOY'
          set -euo pipefail
          cd /opt/fayeeku
          export FAYEEKU_IMAGE="$1"
          docker compose pull app
          docker compose --profile app up -d
          for i in $(seq 1 60); do
            if curl -sf http://127.0.0.1:4100/api/health; then
              echo
              echo "Version déployée : $(docker inspect --format '{{.Config.Image}}' fayeeku_app)"
              echo "Empreinte : $(docker image inspect --format '{{index .RepoDigests 0}}' "$FAYEEKU_IMAGE")"
              exit 0
            fi
            sleep 2
          done
          echo "Contrôle de santé en échec après le déploiement de $FAYEEKU_IMAGE" >&2
          docker compose logs --tail 100 app >&2
          exit 1
          DEPLOY

      # Tests après déploiement, depuis Internet, sur l'adresse publique en HTTPS
      - name: Vérifications après déploiement (adresse publique)
        env:
          PROD_URL: ${{ vars.PROD_URL }}
        run: |
          set -euo pipefail
          test -n "$PROD_URL"
          echo "## Vérifications après déploiement — $PROD_URL" >> "$GITHUB_STEP_SUMMARY"
          check() {
            local code; code=$(curl -s -o /tmp/r -w '%{http_code}' "$PROD_URL$1")
            echo "- \`$1\` : HTTP $code" | tee -a "$GITHUB_STEP_SUMMARY"
            [ "$code" = "$2" ]
          }
          check /api/health 200
          grep -q '"database":"ok"' /tmp/r
          grep -q "\"version\":\"$GITHUB_REF_NAME\"" /tmp/r || { echo "::error::La version en ligne n'est pas $GITHUB_REF_NAME"; cat /tmp/r; exit 1; }
          echo "- Version en ligne = $GITHUB_REF_NAME (commit $GITHUB_SHA)" | tee -a "$GITHUB_STEP_SUMMARY"
          check / 200
          grep -qi '<div id="root">' /tmp/r
          check /api/merchant/overview 401   # espace marchand refusé sans connexion
          check /api/receipts/jeton-inexistant 404
          curl -sI "$PROD_URL" | grep -qi '^strict-transport-security' && echo "- En-tête HSTS présent" | tee -a "$GITHUB_STEP_SUMMARY"
          echo "Toutes les vérifications après déploiement sont réussies."
```

---saut
## Annexe I — Guide d'entretien proposé pour le recueil des besoins

> Guide préparé pour l'enquête à mener auprès des écoles, centres de formation, salles de sport et associations. Il ne contient aucun résultat. Durée indicative : 20 à 30 minutes. L'accord de la personne est demandé, et aucune donnée personnelle inutile n'est notée.

**1. Présentation de la structure**

- Type de structure, nombre approximatif de membres, élèves ou adhérents.
- Personne chargée des encaissements.

**2. Encaissements actuels**

- Quels paiements sont récurrents (mensuels, trimestriels…) et pour quels montants ?
- Quelle part est payée en espèces, par Wave, par Orange Money ou par un autre moyen ?
- Comment savez-vous qui a payé et qui n'a pas payé ? Avec quel outil (cahier, Excel, application) ?

**3. Retards et relances**

- À quelle fréquence constatez-vous des retards ?
- Comment relancez-vous ? Combien de temps cela prend-il chaque mois ?
- Que se passe-t-il en cas d'impayé prolongé ?

**4. Preuves et reçus**

- Délivrez-vous des reçus ? Sous quelle forme ?
- Avez-vous déjà rencontré des contestations ou de fausses preuves de paiement ?

**5. Attentes**

- Qu'attendriez-vous d'un outil de suivi des paiements ?
- Les rappels WhatsApp automatiques vous paraissent-ils acceptables pour vos membres ?
- Quel prix mensuel vous paraîtrait raisonnable ?

**6. Réaction au prototype (facultatif)**

- Après une courte démonstration : qu'est-ce qui vous paraît utile, inutile ou manquant ?
