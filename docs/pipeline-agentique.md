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

## 5. Évaluation

| Mesure | Valeur observée |
|---|---|
| Défauts détectés par les contrôles automatiques avant validation | 10 (registre A-01 à A-10 du plan de tests) |
| Faux échecs dus aux scripts de test eux-mêmes | Une dizaine, tous corrigés dans le script et non dans l'application : texte mis en majuscules par CSS, espaces insécables dans les montants, attente trop courte, menu resté ouvert, nom de test invalide, limite anti-abus atteinte par la mesure de performance, largeur minimale de la fenêtre Chrome |
| Exemples d'erreurs de l'agent rattrapées | Apostrophe non échappée qui cassait la compilation (A-08) ; tests mal écrits (nom d'entreprise trop court) ; capture mobile faussée par la largeur minimale de Chrome |
| Limites | L'agent ne peut pas tester Wave réel sans compte ; ses affirmations doivent être vérifiées (le canevas l'exige) ; le coût en abonnement n'a pas été mesuré |

**Comparaison à une exécution manuelle :** non mesurée de façon rigoureuse. À documenter par l'étudiant s'il
souhaite la présenter (par exemple en refaisant seul une fonctionnalité et en comparant temps et défauts).

## 6. Extension conçue (non réalisée) : revue automatique dans la CI

Un job supplémentaire du pipeline ferait relire chaque proposition de modification par un agent :

1. Déclencheur : ouverture d'une proposition de modification (pull request).
2. Entrées : le diff, limité aux fichiers modifiés.
3. Sortie : un commentaire de revue (risques de sécurité, tests manquants), **sans droit d'écriture sur le code**.
4. Contrôles : jeton à permissions minimales (lecture du dépôt, écriture de commentaires), délai maximal de
   10 minutes, plafond de coût par exécution.
5. Décision : la fusion reste soumise aux contrôles CI et à l'approbation humaine ; l'avis de l'agent est
   consultatif.
