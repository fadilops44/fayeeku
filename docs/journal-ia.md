# Journal d'usage de l'IA et déclaration — Fayeeku

> Annexe exigée par le canevas (§ 5 et § 7). **À relire, compléter et signer par l'étudiant.**
> Les lignes ci-dessous décrivent ce qui a été fait ; l'étudiant reste responsable du contenu remis et doit
> pouvoir expliquer chaque choix et chaque partie du code.

## 1. Journal synthétique

| Date et outil | Usage et élément concerné | Vérification et décision |
|---|---|---|
| Février–mars 2026 — Google AI Studio (Gemini) | Génération du prototype d'interface React (pages, styles, graphiques) — commit `19fc80e` | Génération d'une interface de gestion des paiements récurrents à partir d'une description du besoin ; seule la base visuelle a été conservée. Analyse ultérieure : 4 bugs bloquants et des contenus inventés (chiffres de clientèle, faux témoignage) — corrigés ou retirés |
| 31 oct. 2026 — Claude Code (Claude Opus 5.5) | Localisation du projet sur le poste, lancement, analyse de l'état réel du prototype | Constat vérifié par lecture du code et exécution dans un navigateur |
| 6 nov. 2026 — Claude Code | Correction de 4 bugs de la démo — commit `6a50292` | Parcours rejoué dans Chrome : 10/10 |
| 6 nov. 2026 — Claude Code (recherche web) | Étude des API Wave Checkout et Orange Money | Documentation officielle Wave consultée ([checkout](https://docs.wave.com/checkout), [webhook](https://docs.wave.com/webhook)). Pour Orange Money, seules des sources secondaires et contradictoires ont été trouvées → intégration non réalisée, simulée |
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

## 2. Contrôles effectués sur les productions de l'IA

- Code : vérification des types, 40 tests automatisés, parcours de bout en bout dans un vrai navigateur, contre le
  serveur de développement et contre l'image de production.
- Faits techniques : vérifiés sur la documentation officielle quand elle existe (Wave) ; signalés comme non
  confirmés sinon (Orange Money).
- Données : uniquement fictives (noms, numéros en 77 000…, entreprises « (démo) »).
- Contenus : suppression des affirmations non démontrées (chiffres de clientèle, taux de recouvrement, faux
  témoignage attribué à une entreprise réelle, conformité réglementaire non vérifiée).

## 3. Limites constatées

- Erreurs de l'agent rattrapées par les contrôles (voir [`pipeline-agentique.md`](pipeline-agentique.md) § 5).
- L'intégration Wave réelle est écrite d'après la documentation mais n'a pas été testée sans compte marchand.
- Le recueil des besoins (entretiens, questionnaires) n'a **pas** été produit par l'IA et ne doit pas l'être.

## 4. Déclaration relative à l'usage de l'IA

La déclaration complète, datée et signée par l'étudiant, figure en annexe A du mémoire.
