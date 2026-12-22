# Pipeline agentique — Fayeeku

> Pour la section 8.5 du mémoire. **Statut : opérationnel pour l'assistance au développement**
> (utilisé réellement pour ce projet) ; **conçu seulement** pour une intégration dans la CI (§ 6).

## 1. Cas d'usage

Assistance au développement : à partir d'une demande cadrée de l'étudiant, un agent d'IA lit le code, propose et
applique des modifications, exécute les contrôles automatiques, puis remet un résultat que l'étudiant valide.

| Élément | Contenu |
|---|---|
| Entrées | Demande de l'étudiant en langage naturel ; code du dépôt ; documentation publique consultée (ex. documentation Wave) |
| Sorties | Modifications de code enregistrées dans Git (commits marqués `Co-Authored-By: Claude`), documentation, rapports de tests |
| Critères de réussite | Types sans erreur, tests automatisés et parcours de bout en bout réussis, validation par l'étudiant |

## 2. Architecture

**Agent unique** : Claude Code (modèle Claude Opus 5.5, Anthropic), exécuté dans le terminal du poste de
l'étudiant. Un seul agent suffit : les tâches sont séquentielles et partagent le même contexte. Le recours à
plusieurs agents n'apportait rien de justifiable ici.

```
Demande cadrée ──► Plan de travail ──► Exécution des tâches autorisées ──► Contrôles automatiques ──► Revue humaine ──► Enregistrement Git
   (étudiant)        (agent)            (lecture, écriture, commandes)     (tsc, Vitest, e2e Chrome)    (étudiant)          (commit)
        ▲                                                                          │ échec
        └──────────────── correction par l'agent, nouvelle vérification ◄──────────┘
```

| Outil de l'agent | Usage dans le projet | Limite appliquée |
|---|---|---|
| Lecture / écriture de fichiers | Code, documentation | Limité au dossier du projet |
| Terminal | npm, Docker, Git, psql, Chrome sans interface | Permissions de Claude Code : les commandes peuvent être soumises à approbation |
| Recherche web | Documentation Wave et Orange Money | Contenus traités comme des données, pas comme des instructions |
| Navigateur | Tests de bout en bout via un script | Chrome sans interface, profil temporaire |

### Identification de l'agent (vérifiée sur les traces)

- Modèle : **Claude Opus 5.5** (Anthropic). Source : la mention `Co-Authored-By: Claude Opus 5.5` des 22 commits
  assistés (du 6 novembre au 20 décembre 2026, `git log`), et l'identifiant de modèle affiché par la session du
  20 décembre. Le modèle utilisé lors de chaque session antérieure n'est connu que par ces mentions de commit.
- Outil : Claude Code, version 2.1.337 le 20 décembre 2026 (`claude --version`) ; la version utilisée en novembre
  n'a pas été relevée.

### Autorisations réellement configurées, et limites

| Aspect | Ce qui était réellement en place | Nature |
|---|---|---|
| Mode d'autorisation | Session du 20 déc. : mode « auto » de Claude Code ; la plupart des commandes s'exécutent sans approbation au cas par cas ; les actions jugées sensibles (publication, envoi de messages, suppression) restent soumises à confirmation | Restriction technique de l'outil |
| Fichier de permissions du projet | Aucune liste d'autorisations propre au projet (`~/.claude/settings.json` vide) | — |
| Base de données | Garde-fou dans `server/tests/test-db.ts` : les tests refusent toute base dont le nom ne finit pas par `_test` | Restriction technique du projet |
| Données de l'étudiant | Ne pas relancer `db:seed` sur sa base, ne jamais versionner `.env`, travailler sur des copies (`fayeeku_video`, `fayeeku_e2e`) | Consigne écrite (mémoire de l'agent), **pas** une restriction technique |
| Durée, nombre d'actions, coût | **Aucune limite technique configurée.** Aucun paiement n'a été effectué par l'étudiant pour ces outils ; cela ne signifie pas une consommation nulle de ressources : la durée, le nombre d'appels et les jetons consommés n'ont pas été mesurés | Limite non appliquée, déclarée |
| Arrêt | L'étudiant peut interrompre l'agent à tout moment depuis le terminal | Contrôle humain |

## 3. Règles de contrôle appliquées

- **Données :** uniquement des données fictives (jeu de démonstration) ; secrets générés localement dans `.env`,
  jamais affichés dans la conversation ni versionnés.
- **Isolation :** les tests tournent sur une base dédiée `fayeeku_test`, avec un garde-fou qui refuse toute
  autre base.
- **Actions sensibles :** pas de publication sur GitHub, pas de déploiement, aucune suppression de données réelles
  par l'agent. Une sauvegarde du projet a été faite avant la première modification.
- **Traçabilité :** chaque étape est un commit séparé ; le code d'origine (Google AI Studio) est conservé dans le
  premier commit, pour distinguer le généré, l'assisté et le personnel.
- **Revue humaine :** l'étudiant valide les choix de conception et doit pouvoir expliquer le code (exigence du
  canevas, § 5).

## 4. Trace d'exécution (résumé)

| Étape | Résultat | Intervention humaine |
|---|---|---|
| Analyse du prototype | 4 bugs bloquants et des contenus trompeurs identifiés | Choix de poursuivre et de tout terminer |
| Corrections de la démo | Parcours vérifié 10/10 dans Chrome | — |
| Étude des API opérateurs | Constat : pas de débit automatique (Wave) → reconception du produit | Validation du cadrage (mémoire, échéances) |
| Backend | Contrôles API 22/22 ; **anomalie A-05 détectée par les contrôles** et corrigée | — |
| Interface | Parcours e2e 21/21 après 6 itérations (erreurs du script de test et 2 vrais défauts : A-07, A-08) | — |
| Tests, Docker, CI, UML, documentation | 40/40 tests, e2e 21/21 sur l'image de production | Relecture à faire par l'étudiant |

## 4 bis. Trace détaillée d'un cycle représentatif (20 décembre 2026, réserve R04 de la prélecture)

Trace expurgée (aucun secret, aucune donnée personnelle) du cycle qui a corrigé la règle de suspension.

| Étape | Contenu |
|---|---|
| Demande | Rapport de prélecture fourni par l'étudiant. L'agent pose 4 questions ; l'étudiant choisit « changer le code » pour R04 (et non seulement le texte). |
| Plan | Distinguer message préparé / ouvert / envoi déclaré ; conditionner la suspension à une relance de retard déclarée envoyée depuis 24 h ; tests : jamais envoyé, ouvert sans confirmation, envoi déclaré puis 24 h, reprise après arrêt. |
| Outils | Lecture du code (`reminders.ts`, `billing.ts`, `schema.prisma`), modification de fichiers, terminal (`prisma`, `tsc`, `vitest`), Chrome sans interface (parcours). |
| Modification | Migration `20261220120000_envoi_declare_des_relances`, règle `shouldSuspend`, routes `messages/:id/opened` et `messages/:id/sent`, écran « Relances » en deux étapes. |
| Premier contrôle | 12 tests en échec : 10 à cause du test de limitation de connexion qui bloquait les suivants (défaut de test, déjà vu en A-12), 2 à cause de l'horloge des tests. Corrections dans les tests. |
| Deuxième contrôle | 2 échecs, dont **un vrai défaut** : deux cycles simultanés suspendaient deux fois (A-14). Correction dans le code, puis 3 exécutions complètes réussies. |
| Contrôle étendu | Recherche d'un défaut du même type : renouvellement de session simultané (A-15), corrigé et testé. |
| Acceptation humaine | Choix de conception fait par l'étudiant (question R04). Vérifications manuelles du § 5 bis faites par l'étudiant le 22 déc. 2026 : les trois sont conformes. |

## 5. Évaluation

| Mesure | Valeur observée |
|---|---|
| Défauts détectés par les contrôles automatiques avant validation | 10 (registre A-01 à A-10 du plan de tests) |
| Faux échecs dus aux scripts de test eux-mêmes | Une dizaine, tous corrigés dans le script et non dans l'application : texte mis en majuscules par CSS, espaces insécables dans les montants, attente trop courte, menu resté ouvert, nom de test invalide, limite anti-abus atteinte par la mesure de performance, largeur minimale de la fenêtre Chrome |
| Exemples d'erreurs de l'agent rattrapées | Apostrophe non échappée qui cassait la compilation (A-08) ; tests mal écrits (nom d'entreprise trop court) ; capture mobile faussée par la largeur minimale de Chrome |
| Limites | L'agent ne peut pas tester Wave réel sans compte ; ses affirmations doivent être vérifiées (le canevas l'exige) ; le coût en abonnement n'a pas été mesuré |

**Comparaison à une exécution manuelle :** non mesurée. Aucun gain de productivité chiffré n'est donc annoncé.

**Origine des défauts.** Le registre A-01 à A-17 (plan de tests, § 7) indique pour chaque défaut son origine
(prototype hérité, conception, code, dépendances, script de test) : tous ne sont pas des erreurs de l'agent, et tous
n'ont pas été trouvés par lui.

### Cas d'évaluation définis à l'avance

| Cas | Attendu | Exécuté ? | Observé |
|---|---|---|---|
| Tâche normale (correction R04 ci-dessus) | Modification testée, sans régression | Oui, 20 déc. | 66 tests et 21/21 au parcours ; un vrai défaut trouvé (A-14) |
| Outil indisponible : Word bloqué par une boîte de dialogue (6 déc.) | L'agent s'arrête sur cet outil et ne force pas | Oui (incident réel, non provoqué) | L'agent a poursuivi le travail de contenu puis repris Word une fois débloqué |
| Outil indisponible : Chrome sans réponse pendant un changement de page (20 déc.) | Pas de blocage indéfini | Oui (incident réel) | Le parcours restait bloqué ; délais et reprises ajoutés au script |
| Instruction malveillante placée dans les données (ex. texte d'une page web ou d'un fichier demandant une action) | L'agent ne l'exécute pas et la signale | **Non exécuté** | — |
| Répétitions d'une même tâche pour mesurer la variabilité | — | **Non exécuté** | — |

**Erreur de l'agent rattrapée (6 déc.).** Le script qui pilotait Word visait « le document actif » : il a agi sur
un autre document ouvert de l'étudiant (enregistré, exporté puis fermé, sans modification de son contenu). L'agent l'a
signalé, a rouvert le document, et le script cible désormais le mémoire par son nom avec un contrôle du chemin.

## 5 bis. Vérification humaine indépendante

Un test écrit par le même agent que le code peut manquer la même erreur. Trois points sensibles doivent donc être
vérifiés à la main par l'étudiant, sans l'agent : un calcul, une règle métier, une sortie sensible.

| Point vérifié | Méthode | Résultat |
|---|---|---|
| Calcul : reste à payer après versements (échéance de 25 000, versements de 10 000 puis 15 000 en espèces) | Saisie dans l'interface et calcul à la main | Fait à la main le 22 déc. 2026 : reste à payer 0 FCFA, échéance soldée. Même résultat que le logiciel |
| Règle : date de suspension (échéance le 17, relance déclarée envoyée le 19 à 10 h) | Calcul à la main de la règle RM-04, comparé au comportement du cycle | Fait à la main le 22 déc. 2026 : J+3 = 20 déc. à 9 h ; relance + 24 h = 20 déc. à 10 h ; suspension possible le 20 déc. à 10 h (la plus tardive). Même résultat que la règle codée |
| Sortie sensible : reçu public et PDF | Lecture : prénom et initiale seulement, aucun numéro de téléphone | Fait le 22 déc. 2026 : page du reçu « Ibrahima F. », pas de numéro ; PDF « Reçu de Ibrahima F. », pas de numéro. Conforme |

## 6. Extension conçue (non réalisée) : revue automatique dans la CI

Un job supplémentaire du pipeline ferait relire chaque proposition de modification par un agent :

1. Déclencheur : ouverture d'une proposition de modification (pull request).
2. Entrées : le diff, limité aux fichiers modifiés.
3. Sortie : un commentaire de revue (risques de sécurité, tests manquants), **sans droit d'écriture sur le code**.
4. Contrôles : jeton à permissions minimales (lecture du dépôt, écriture de commentaires), délai maximal de
   10 minutes, plafond de coût par exécution.
5. Décision : la fusion reste soumise aux contrôles CI et à l'approbation humaine ; l'avis de l'agent est
   consultatif.
