# Partie 2 — Pilotage et conception de la solution

Cette deuxième partie présente la manière dont le projet a été conduit (chapitre 3), la solution conçue pour répondre aux exigences (chapitre 4) et le coût du projet (chapitre 5).

## Chapitre 3 — Gestion du projet et choix méthodologique

### 3.1 Démarches de gestion de projet envisagées

Tableau: Comparaison des démarches de gestion de projet
| Démarche | Principe | Avantages pour ce projet | Inconvénients pour ce projet |
|---|---|---|---|
| Cascade | Phases successives : besoins, conception, réalisation, tests | Simple à planifier ; documentation complète | Les besoins découverts en cours de route (espèces, versements) ne trouvent pas leur place ; tests tardifs |
| Cycle en V | Cascade où chaque phase de conception a sa phase de test | Lien fort entre exigences et tests | Même rigidité que la cascade |
| Scrum | Sprints de durée fixe, rôles (responsable produit, Scrum Master, équipe), cérémonies | Livraisons régulières, adaptation | Rôles et cérémonies sans objet pour un étudiant seul |
| Kanban | Flux continu de tâches visualisé sur un tableau, travail en cours limité | Léger, adapté à une personne | Peu de jalons formels |
| **Itératif et incrémental** (retenu) | Livrer le produit par incréments fonctionnels, chacun vérifié avant le suivant | Adapté à un projet individuel et à des besoins qui évoluent ; chaque incrément est testé et enregistré dans Git | Exige une discipline de vérification à chaque étape |

**Démarche retenue : itérative et incrémentale**, avec un suivi des tâches de type Kanban dans **Trello**. L'avancement du code est suivi dans **Git**.

Ce choix se justifie par trois raisons :

1. Le projet est mené par une seule personne : les rôles et cérémonies de Scrum n'ont pas d'objet.
2. Les besoins ont évolué pendant le projet : l'impossibilité du prélèvement automatique, découverte en étudiant la documentation de Wave, a obligé à repenser le produit, et quatre exigences (EF-14 à EF-17) ont été ajoutées en cours de route.
3. Chaque incrément peut être vérifié automatiquement : tests, parcours complet dans un navigateur.

### 3.2 Mode de gestion et méthode de collecte

Deux choses sont à distinguer :

- **Le mode de gestion du projet** : la démarche itérative et incrémentale décrite ci-dessus, qui organise le travail dans le temps.
- **La méthode de collecte et d'analyse des données** : la manière dont les besoins ont été recueillis et analysés (section 2.1). Elle combine l'observation et les échanges informels avec un vendeur d'abonnements IPTV, l'analyse documentaire de l'API Wave et l'expérimentation sur le prototype. Les besoins recueillis ont été traduits en exigences priorisées (MoSCoW) avec des critères mesurables, puis reliés aux tests.

### 3.3 Rôles et découpage des tâches

Tableau: Découpage du projet en lots de travail
| Lot | Tâches principales | Responsable | Livrables |
|---|---|---|---|
| L1 — Cadrage | Analyse du prototype, étude des API des opérateurs, définition du périmètre | Étudiant (assisté par IA pour l'analyse) | Constat (section 1.2.5), contrainte des opérateurs (section 1.2.3) |
| L2 — Besoins | Recueil auprès des utilisateurs, spécification, priorisation | Étudiant | Exigences (chapitre 2) |
| L3 — Conception | Modèle de données, architecture, règles métier, diagrammes UML | Étudiant (assisté par IA) | Chapitre 4, diagrammes |
| L4 — Réalisation | Corrections du prototype, serveur, paiements, cycle de facturation, interface | Étudiant (assisté par IA) | Code dans Git |
| L5 — Tests | Tests unitaires, d'intégration, de bout en bout, performance, restauration | Étudiant (assisté par IA) | Chapitre 7, preuves datées |
| L6 — Déploiement | Image Docker, pipeline CI/CD, Terraform et Ansible, préproduction en ligne, procédure | Étudiant (assisté par IA) | Chapitre 8, guide d'installation |
| L7 — Rédaction et soutenance | Mémoire, annexes, support et démonstration | Étudiant | Mémoire, présentation, vidéo de secours |

### 3.4 Planification prévue et réalisée

**Planning prévu.** Aucun planning daté n'a été établi au démarrage. Le travail a été organisé par tâches dans Trello (à faire, en cours, terminé), avec deux échéances fixées par l'école : la prélecture puis le dépôt final. L'absence de planning daté est une faiblesse de pilotage : elle rend les écarts difficiles à mesurer. Elle est retenue comme enseignement pour les projets suivants.

Le tableau ci-dessous présente le planning **réalisé**, reconstitué à partir de l'historique Git et du journal d'usage de l'IA.

Tableau: Planning réalisé
| Période | Activité | Lot | Trace |
|---|---|---|---|
| Février–mars 2026 | Génération du prototype d'interface avec Google AI Studio | — | Commit `19fc80e` |
| 31 octobre 2026 | Reprise du projet : localisation, lancement, analyse de l'état réel du prototype | L1 | Journal d'IA |
| 6 novembre 2026 | Correction des défauts bloquants de la démonstration | L4 | Commit `6a50292` |
| 6 novembre 2026 | Étude des API Wave et Orange Money ; reconception (pas de débit automatique) | L1, L3 | Journal d'IA |
| 6 novembre 2026 | Serveur, base de données, paiements et relances ; branchement de l'interface | L3, L4 | Commits `551770b`, `031b907` |
| 6 novembre 2026 | Tests automatisés, image Docker, pipeline CI/CD, UML, sauvegardes, documentation | L5, L6 | Commits `0883ed9`, `b3fbb05` |
| 6 novembre 2026 | Pagination, révocation de session, espèces, reçus, versements, annulation | L4, L5 | Commits `829bcb1` à `1447bf6` |
| Début 2026, puis après la réalisation | Échanges avec le vendeur IPTV : constat de départ, puis présentation de Fayeeku | L2 | Section 2.1 |
| 16 novembre – 6 décembre 2026 | Rédaction du mémoire, page de garde au modèle de l'école, sources et chiffrage | L7 | Version de prélecture (108 pages) |
| 18 décembre 2026 | Vidéo de présentation et de secours (toutes les fonctionnalités, données fictives) | L7 | Fichier vidéo |
| 20 décembre 2026 | Réception du rapport de prélecture (daté du 16 décembre) ; corrections du code, des tests, des preuves et du mémoire | L5, L7 | Commits `3213a83` et suivants ; annexe D |
| 23 décembre 2026 | Dépôt de la version numérique corrigée | L7 | Consigne de l'école du 20 décembre |
| 25 décembre 2026 | Dépôt de la version papier | L7 | Consigne de l'école du 20 décembre |
| 26 décembre 2026 | Soutenance | L7 | Programme de l'école |

**Écart principal.** L'essentiel du développement a été réalisé sur une période très courte, grâce à l'assistance d'un agent d'IA (section 8.5). Ce rythme n'aurait pas été possible sans cet outil. En contrepartie, l'étudiant doit consacrer le temps restant à **comprendre, vérifier et pouvoir expliquer** l'ensemble du code produit, comme l'exige le canevas. Faute de planning daté au départ, l'écart ne peut pas être mesuré en jours. Deux écarts sont toutefois nets : le recueil des besoins s'est limité à un seul cas, et la version de prélecture a été envoyée après la date initialement annoncée (27 novembre 2026). Le calendrier initial de l'école (dépôt final le 11 décembre, soutenances du 16 au 28 décembre) a ensuite été remplacé par celui communiqué le 20 décembre : version numérique le 23, version papier le 25, soutenance le 26 décembre.

### 3.5 Outils de suivi et gestion des versions

Deux outils ont servi au suivi :

- **Trello**, pour les tâches à faire, en cours et terminées ;
- **Git**, pour le code.

Pour Git, les règles suivantes ont été appliquées :

- **Un commit par incrément cohérent**, avec un message en français qui décrit le changement. Le premier commit conserve le prototype généré par Google AI Studio tel quel : il permet de distinguer ce qui a été généré, ce qui a été assisté et ce qui est personnel.
- **Marquage des contributions de l'IA :** les commits réalisés avec l'assistance de Claude Code portent la mention `Co-Authored-By: Claude`.
- **Commits de code et de documentation séparés**, pour faciliter la relecture.
- **Aucun secret versionné :** le fichier `.env` est exclu par `.gitignore` ; seul un modèle sans secret (`.env.example`) est versionné.
- **Branches :** le pipeline CI/CD est prévu pour les branches `main` (production) et `develop` (intégration). La version remise avec ce mémoire porte l'étiquette Git `memoire-final` ; l'adresse du dépôt est indiquée en annexe F.

### 3.6 Risques et mesures de réduction

Tableau: Registre des risques du projet
| Risque | Probabilité | Impact | Mesure de réduction | Situation actuelle |
|---|---|---|---|---|
| Pas d'accès à l'API Wave de production | Élevée | Élevé | Simulateur reproduisant le format des notifications décrit par Wave ; code Wave écrit d'après la documentation officielle | Risque réalisé : paiement réel non testé (T-37) |
| Débit automatique impossible | Avérée | Élevé | Reconception : lien permanent, rappels, suspension | Traité par la conception |
| Code produit par IA mal compris ou erroné | Moyenne | Élevé | Tests automatisés, parcours complet, relecture, journal d'IA | Défauts détectés et corrigés (registre A-01 à A-17, dont deux défauts de concurrence trouvés après la prélecture) ; trois vérifications manuelles faites par l'étudiant le 22 déc. 2026, toutes conformes (section 8.5) |
| Contenus inventés (chiffres, témoignages) | Avérée dans le prototype | Élevé | Exigence ENF-HON-01, retrait des contenus | Traité |
| Délai trop court | Moyenne | Élevé | Priorisation MoSCoW ; perspectives explicites | Fonctionnalités secondaires reportées |
| Perte de données ou de code | Faible | Élevé | Git, sauvegarde du projet avant modification, scripts de sauvegarde et de restauration testés | Traité |
| Panne de la démonstration le jour de la soutenance | Moyenne | Élevé | Scénario répété, données de démo réinitialisables, captures datées, vidéo de secours | Vidéo enregistrée le 18 décembre 2026 (11 min 24) |
| Dépendances vulnérables | Moyenne | Moyen | Audit automatique, blocage des failles critiques dans le pipeline | Failles « élevées » restantes analysées et acceptées (chapitre 4) ; `ws` corrigée le 20 décembre |

### 3.7 Jalons, écarts et validations

Tableau: Jalons du projet
| Jalon | Date | Statut |
|---|---|---|
| Prototype fonctionnel (serveur, paiements simulés, relances) | 6 novembre 2026 | Atteint |
| Fonctionnalités terrain (espèces, reçus, versements, annulation) | 6 novembre 2026 | Atteint |
| Recueil des besoins | Début 2026 | Partiel : un seul cas (vendeur IPTV) |
| Dépôt pour prélecture | Annoncé pour le 27 novembre 2026 | Envoyé le 6 décembre 2026 |
| Retour de prélecture | Rapport daté du 16 décembre 2026 | Reçu le 20 décembre ; 15 réserves traitées (annexe D) |
| Publication du dépôt et première exécution du pipeline | Avant la soutenance | Voir section 8.3 |
| Mise en ligne de la démonstration | Avant la soutenance | Atteint le 23 décembre 2026 : préproduction AWS, données fictives (section 8.1) |
| Dépôt de la version corrigée | 23 décembre 2026 (numérique), 25 décembre (papier) | Version présente |

**Validations.** Aucun échange formel n'a eu lieu avec l'encadreur avant la prélecture. La prélecture a donc constitué la première validation : son rapport formule 15 réserves (R01 à R15), dont 4 prioritaires. Chacune est consignée en annexe D avec la correction apportée, la section modifiée et la preuve.

## Chapitre 4 — Conception fonctionnelle et technique du système

### 4.1 Solution proposée

Fayeeku planifie les échéances de paiement récurrentes d'un marchand. Chaque membre reçoit un lien de paiement personnel (Wave, Orange Money), et les rappels WhatsApp sont préparés au bon moment. Le marchand suit le recouvrement, y compris les paiements en espèces. Fayeeku ne détient jamais les fonds et ne débite jamais un client sans son accord.

Le diagramme de contexte ci-dessous situe le système parmi ses acteurs et les services externes. Wave est le seul opérateur intégré par son API. Orange Money utilise la même interface interne, mais il n'est pas branché. WhatsApp n'est utilisé qu'au travers de liens de partage (`wa.me`) : c'est le marchand qui envoie le message d'un clic.

![Diagramme de contexte (réalisation personnelle)](docs/uml/export/01-contexte.png)

Tableau: Choix de conception structurants
| Décision | Raison | Alternative écartée |
|---|---|---|
| Pas de débit automatique : échéances, rappels et lien de paiement | L'API Wave Checkout impose la validation du client à chaque paiement (session de 30 min) | Prélèvement automatique : impossible avec les API publiques consultées |
| Lien permanent par membre (`/pay/<jeton>`), session Wave créée au clic | Une session Wave expire en 30 min ; un lien envoyé à J-2 doit rester valable | Envoyer directement l'adresse Wave : expirée quand le membre l'ouvre |
| L'argent va sur le compte Wave du marchand (clé d'API par marchand) | Fayeeku ne détient pas de fonds | Fayeeku intermédiaire : contraintes réglementaires et reversements |
| Relances par liens `wa.me` envoyés d'un clic par le marchand | Fonctionne immédiatement, sans coût ni validation de modèles de messages | API WhatsApp Business : validation de compte et facturation par message (perspective) |
| Simulateur au format Wave (mêmes notifications signées, vraie requête HTTP) | Démontrer et tester toute la chaîne sans compte marchand ; le code de production est le même | Paiement simulé dans le navigateur (prototype initial) : ne teste rien du serveur |
| L'échéance comme unité de suivi, et non la transaction | Le marchand suit « qui a payé quoi » ; une échéance peut connaître plusieurs tentatives et plusieurs versements | Liste de transactions seule : ne montre pas les impayés sans tentative |
| Calendrier calculé depuis une date de référence | Pas de dérive en fin de mois (31 janv. → 28 févr. → 31 mars) | Ajouter un mois à l'échéance précédente : 31 → 28 → 28 → 28… |

### 4.2 Conception fonctionnelle

#### 4.2.1 Parcours utilisateurs

**Parcours du marchand.**

1. Il crée son compte, puis ajoute ses membres un par un ou par import d'un fichier CSV.
2. Il crée un plan de paiement (par exemple « Frais de formation mensuels », 25 000 FCFA, mensuel) et y inscrit des membres. Chaque membre obtient un lien personnel, que le marchand peut envoyer par WhatsApp.
3. Chaque jour, il consulte le tableau de bord (encaissé du mois, à encaisser, en retard) et la page « Relances », où les messages sont prêts à être envoyés d'un clic.
4. Quand un membre paie au guichet, il enregistre le paiement en espèces, total ou partiel, et envoie le reçu.

**Parcours du membre.**

1. Il reçoit un rappel WhatsApp contenant son lien.
2. Il ouvre le lien sans créer de compte et voit le motif, le montant et la date.
3. Il choisit Wave et valide le paiement dans son application, puis il revient sur la page qui confirme le paiement.
4. Il reçoit un reçu dont le QR code permet à quiconque de vérifier l'authenticité.

#### 4.2.2 Règles métier

Tableau: Principales règles métier
| Règle | Énoncé |
|---|---|
| RM-01 Génération des échéances | Une échéance est créée 48 h avant sa date, pour permettre le rappel J-2. Une inscription n'a qu'une échéance par date. |
| RM-02 Calendrier | La n-ième échéance est calculée depuis la date de début du plan, et non depuis l'échéance précédente. Un jour inexistant est ramené au dernier jour du mois. |
| RM-03 Rappels | Étapes J-2, J-1, J0, J+6 h, J+1, J+2. Chaque étape n'est préparée qu'une fois. Après une interruption du service, seule la dernière étape échue est préparée : le membre ne reçoit pas six messages d'un coup. Fayeeku **prépare** les messages ; c'est le gérant qui les envoie depuis WhatsApp. Un message est donc « préparé », puis « ouvert dans WhatsApp », puis « envoi déclaré » quand le gérant confirme l'avoir envoyé. La réception par le membre n'est pas vérifiable. |
| RM-04 Suspension | Une inscription est suspendue si l'échéance est impayée à partir de J+3, **et** si une relance de retard a été **déclarée envoyée** par le gérant depuis au moins 24 h. Une relance seulement préparée, ou ouverte dans WhatsApp sans confirmation, ne suffit pas. La garantie porte sur l'envoi déclaré, pas sur la lecture du message. |
| RM-05 Réactivation | Un paiement, même tardif, règle l'impayé le plus ancien. L'inscription est réactivée quand il ne reste aucun impayé. |
| RM-06 Pause | La reprise d'un plan mis en pause ne facture pas les périodes de la pause. |
| RM-07 Paiement en plusieurs fois | Autorisé plan par plan. Versement d'au moins 1 000 FCFA et d'au plus le reste à payer ; un reste inférieur à 1 000 FCFA (par exemple 500) se paie toujours en une fois. L'échéance est payée quand le total versé atteint le montant dû. |
| RM-08 Espèces | Le marchand peut encaisser un montant partiel, jamais supérieur au reste à payer. L'auteur de la saisie est enregistré. Si un paiement mobile commencé avant arrive après le solde en espèces, il est enregistré (l'argent a réellement été versé) et signalé comme **trop-perçu**, à rembourser par le marchand. Une même notification reçue deux fois n'est comptée qu'une fois. |
| RM-09 Annulation | Seul un encaissement en espèces peut être annulé, avec un motif obligatoire. Il n'est jamais supprimé ; l'échéance redevient à payer. Si cet encaissement avait réactivé une inscription, celle-ci reste active, puis le cycle suivant la suspend de nouveau si les conditions de RM-04 sont toujours réunies. |
| RM-10 Montants encaissés | Les indicateurs additionnent chaque versement réussi à sa date. Les montants en retard et à venir sont des restes à payer. |

#### 4.2.3 États d'une échéance et d'une inscription

Le diagramme d'états ci-dessous résume les règles RM-03 à RM-09.

- Une **échéance** naît « à payer » (PENDING) et y reste tant que des rappels sont préparés ou que des versements partiels arrivent. Elle passe à « payée » (PAID) quand le total versé atteint le montant dû, ou à « impayée » (FAILED) selon la règle RM-04. **« Payée » n'est pas un état final** : l'annulation de l'encaissement en espèces qui la soldait la ramène à PENDING. C'est pourquoi le diagramme ne relie PAID à aucune fin.
- Un **message de relance** est préparé (TO_SEND), ouvert dans WhatsApp (OPENED) ou déclaré envoyé (SENT).
- Une **inscription** peut être active, en pause ou suspendue.

![Diagramme d'états de l'échéance et de l'inscription (réalisation personnelle)](docs/uml/export/06-etats.png)

#### 4.2.4 Maquettes

L'interface du prototype initial, générée par Google AI Studio, a servi de maquette : son organisation en pages (tableau de bord, membres, abonnements, paiements, relances, rapports, paramètres) a été conservée. Les écrans réalisés sont présentés au chapitre 6. Deux écrans ont été conçus spécifiquement :

- la **page publique de paiement**, pensée d'abord pour le téléphone ;
- la **page de vérification d'un reçu**.

### 4.3 Modélisation

#### 4.3.1 Diagramme de classes

Le modèle de données comprend douze entités. Les plus importantes sont :

- **Plan** : la formule (montant, fréquence) ;
- **Subscription** : l'inscription d'un membre à un plan, avec son jeton de paiement ;
- **Invoice** : l'échéance d'une période, avec le montant déjà versé ;
- **Transaction** : un versement, quelle que soit sa source — Wave, Orange Money, simulateur ou espèces.

Plusieurs contraintes d'unicité de la base protègent contre les doublons. Une inscription n'a qu'une échéance par date, et une notification de paiement n'est enregistrée qu'une fois. Chaque tentative de paiement porte une clé d'idempotence unique.

---paysage
![Diagramme de classes du modèle de données (réalisation personnelle)](docs/uml/export/03-classes.png)
---portrait

Tableau: Entités du modèle de données
| Entité | Rôle | Contraintes clés |
|---|---|---|
| Merchant | Entreprise cliente | Clés Wave chiffrées ; statut actif ou suspendu |
| User | Compte de connexion (marchand ou administrateur) | Email unique ; mot de passe haché |
| RefreshToken | Session longue | Seule l'empreinte SHA-256 du jeton est stockée |
| Customer | Membre qui paie | Rattaché à un seul marchand |
| Plan | Formule : montant, fréquence, canal | Montant entier en FCFA ; option « paiement en plusieurs fois » |
| Subscription | Inscription d'un membre à un plan | Jeton de paiement unique (128 bits aléatoires) ; un membre une seule fois par plan |
| Invoice | Échéance d'une période | Unique par inscription et date ; cumul des versements |
| Transaction | Versement | Clé d'idempotence unique ; jeton de reçu unique ; auteur de la saisie et annulation tracées pour les espèces |
| WebhookEvent | Notification reçue d'un fournisseur | Unique par fournisseur et identifiant d'événement |
| OutboundMessage | Message WhatsApp préparé | Statut « à envoyer » ou « envoyé » |
| Notification, AuditLog | Alertes du marchand et journal des actions | Journal en ajout seul |

#### 4.3.2 Séquence : paiement d'une échéance

Ce scénario est le plus critique du système, parce qu'il touche à l'argent.

1. Le membre ouvre son lien ; l'API renvoie le motif et le montant, sans téléphone ni email.
2. Au clic sur « Payer », l'API réutilise une session ouverte depuis moins de 25 minutes, ce qui évite le double paiement par double clic. Sinon, elle crée une tentative avec une clé d'idempotence et ouvre une session chez Wave.
3. Après la validation par le membre, Wave envoie une notification signée. L'API vérifie la signature HMAC sur le corps brut et l'âge de la notification.
4. L'API applique tout le reste dans **une seule transaction SQL** : enregistrement de l'événement, paiement, échéance, réactivation éventuelle, reçu, notification et audit. En cas d'erreur, rien n'est écrit et Wave peut renvoyer la notification.

![Diagramme de séquence du paiement d'une échéance (réalisation personnelle)](docs/uml/export/04-sequence-paiement.png)

#### 4.3.3 Séquence : cycle de facturation

Le cycle de facturation tourne chaque heure. Il crée les échéances des 48 heures suivantes, prépare les rappels dus et suspend les inscriptions qui remplissent la règle RM-04. Les mises à jour sont **conditionnelles** : si deux cycles se croisent, aucune relance n'est préparée deux fois et une inscription n'est suspendue qu'une fois (cas vérifié par le test T-62, qui a d'abord révélé une double suspension, corrigée). Le gérant envoie ensuite les messages depuis WhatsApp et confirme l'envoi ; seule cette confirmation compte pour la règle RM-04.

---paysage
![Diagramme de séquence du cycle de facturation horaire (réalisation personnelle)](docs/uml/export/05-sequence-cycle.png)
---portrait

#### 4.3.4 Séquence : paiement en espèces et reçu vérifiable

L'encaissement en espèces réutilise la même fonction de règlement que les paiements en ligne. La ligne de l'échéance est **verrouillée** pendant la mise à jour (`SELECT … FOR UPDATE`, qui bloque les autres écritures sur cette ligne jusqu'à la fin de la transaction ; PostgreSQL Global Development Group, s. d.) : deux encaissements simultanés ne peuvent pas lire le même « déjà payé » (test T-59). Le reçu porte un jeton aléatoire de 128 bits. Un reçu falsifié n'a pas de jeton valide : la page de vérification affiche alors « Reçu introuvable ».

![Diagramme de séquence du paiement en espèces et du reçu (réalisation personnelle)](docs/uml/export/09-sequence-especes.png)

**Adaptations au parcours.** Les diagrammes retenus sont ceux que demande le canevas : contexte, cas d'utilisation, classes et séquences des scénarios importants. Un diagramme d'états a été ajouté, car le cycle de vie d'une échéance porte l'essentiel des règles métier. Les diagrammes d'activité n'ont pas été retenus : les séquences décrivent déjà les traitements importants. Tous les diagrammes sont écrits en texte (format Mermaid) et versionnés avec le code.

### 4.4 Architecture

#### 4.4.1 Composants et flux

L'architecture comporte trois blocs :

- **Interface** (navigateur) : React 19, construite par Vite 6. Elle regroupe les pages du marchand et de l'administrateur, et les pages publiques de paiement, de simulation et de reçu. Tous les appels au serveur passent par un seul module (`services/api.ts`), qui garde le jeton d'accès en mémoire et le renouvelle automatiquement.
- **API** (serveur) : Node.js et Express 5, en TypeScript. Le code est découpé en couches :
  - `routes` pour le protocole HTTP ;
  - `services` pour les règles métier ;
  - `payments` pour les fournisseurs, derrière une interface commune ;
  - `lib` pour les utilitaires purs (calendrier, chiffrement) ;
  - `middlewares` pour l'authentification et les erreurs.
- **Données et tâches** : PostgreSQL 16 pour les données ; Redis 7 pour la file de tâches BullMQ qui exécute le cycle de facturation.

![Architecture logicielle : composants et dépendances (réalisation personnelle)](docs/uml/export/07-architecture.png)

#### 4.4.2 Stockage, environnements et dépendances

Le schéma de la base est versionné sous forme de **migrations** Prisma, appliquées automatiquement au démarrage. Trois environnements sont prévus :

- le **développement**, sur le poste, avec le simulateur ;
- la **préproduction**, avec les données de démonstration et le simulateur ;
- la **production**, avec les paiements Wave réels.

Ils sont décrits au chapitre 8. Les dépendances externes sont l'API Wave Checkout et, en option, l'API Gemini pour l'analyse du tableau de bord.

#### 4.4.3 Correspondance entre exigences et composants

Tableau: Correspondance entre exigences et composants (extrait)
| Exigences | Composants principaux |
|---|---|
| EF-01, ENF-SEC-01 | `routes/auth.ts`, `services/auth.ts`, `hooks/useSession.tsx` |
| EF-02, EF-03 | `routes/merchant.ts`, `lib/schedule.ts`, pages Membres et Abonnements |
| EF-04 à EF-06, ENF-SEC-03 | `routes/pay.ts`, `routes/webhooks.ts`, `services/payments.ts`, `payments/` |
| EF-07, EF-08 | `services/billing.ts`, `services/reminders.ts`, `jobs/queue.ts` |
| EF-09 à EF-11 | Pages Tableau de bord, Historique, Console d'administration ; `routes/admin.ts` |
| EF-14 à EF-17 | `services/payments.ts` (règlement, espèces, annulation), `routes/receipts.ts` |
| ENF-SEC-02 | `middlewares/auth.ts` : chaque requête est filtrée par l'identifiant du marchand |
| ENF-SEC-04 | `lib/crypto.ts`, `config/env.ts` |

La matrice complète, qui relie aussi chaque exigence à ses tests, figure en annexe C.

### 4.5 Sécurité et exploitation

Tableau: Risques de sécurité et mesures prévues
| Risque | Mesure | Emplacement |
|---|---|---|
| Vol de mot de passe en base | Hachage bcrypt (coût 12). L'OWASP recommande d'abord Argon2id et accepte bcrypt avec un coût d'au moins 10 (OWASP Foundation, s. d.-a) : un passage à Argon2id est une amélioration possible | `services/auth.ts` |
| Vol de session par un script injecté | Jeton d'accès en mémoire (15 min) ; renouvellement en cookie httpOnly, SameSite=Strict, Secure en production | `services/api.ts`, `routes/auth.ts` |
| Vol d'un jeton de renouvellement | Renouvellement à chaque usage ; réutilisation d'un jeton révoqué → toutes les sessions coupées | `services/auth.ts` |
| Force brute | 10 échecs en 15 min par adresse IP ; 60 requêtes par minute sur la page publique | `express-rate-limit` |
| Accès aux données d'un autre marchand | Chaque requête filtrée par l'identifiant du marchand contenu dans le jeton | `middlewares/auth.ts` |
| Fausse notification de paiement | HMAC-SHA256 sur le corps brut, comparaison à temps constant, âge < 5 min, montant et fournisseur vérifiés | `payments/signature.ts` |
| Double traitement | Identifiant d'événement unique, mises à jour conditionnelles, verrou de ligne | `WebhookEvent`, `billing.ts`, `payments.ts` |
| Fuite des clés Wave des marchands | Chiffrement AES-256-GCM, clé hors base ; jamais renvoyées à l'interface | `lib/crypto.ts` |
| Secrets dans le code | `.env` exclu de Git ; configuration validée au démarrage ; aucune clé dans le navigateur | `config/env.ts` |
| Données saisies malveillantes | Validation Zod de toutes les entrées ; requêtes paramétrées (Prisma) | routes |
| Attaques par le navigateur | En-têtes de sécurité (Helmet : CSP, HSTS, X-Frame-Options) | `app.ts` |
| Exposition de données personnelles | Page publique sans téléphone ni email ; reçu public avec prénom et initiale seulement ; IA : agrégats anonymes | `routes/pay.ts`, `routes/receipts.ts`, `routes/insights.ts` |
| Contestation d'une action | Journal d'audit de toutes les actions sensibles, avec date et auteur | `services/audit.ts` |

**Risques acceptés.** Quatre risques connus sont acceptés à ce stade :

- Une vulnérabilité notée « élevée » dans l'outil en ligne de commande de Prisma. Elle n'est pas atteignable depuis l'application ; sa correction suppose le passage à Prisma 7.
- Un limiteur de requêtes gardé en mémoire, suffisant pour un seul serveur.
- Une politique de sécurité du contenu (CSP) qui autorise des styles en ligne, à cause du chargement de Tailwind CSS par CDN. Cet héritage du prototype est à corriger.
- L'absence de double authentification pour l'administrateur.

**Exploitation.** L'exploitation repose sur quatre dispositifs :

- un contrôle de santé (`/api/health`, base comprise) et le redémarrage automatique des conteneurs ;
- les journaux du conteneur et le journal d'audit métier ;
- des sauvegardes de la base (`pg_dump` compressé, vérifié, conservé 14 jours) et une restauration testée ;
- des migrations appliquées au démarrage.

### 4.6 Choix techniques

Tableau: Choix techniques, versions et alternatives
| Domaine | Retenu (version) | Alternatives étudiées | Justification |
|---|---|---|---|
| Langage | TypeScript 5.8 (interface et serveur) | JavaScript, PHP, Java | Un seul langage, typage partagé, prototype existant en TypeScript |
| Interface | React 19.2 + Vite 6 | Next.js, Vue | Prototype existant en React ; pas besoin de rendu serveur |
| Serveur | Express 5.2 | NestJS, Fastify | Simple et répandu ; gestion native des erreurs asynchrones |
| Base de données | PostgreSQL 16 + Prisma 6.19 | MySQL, MongoDB | Transactions ACID et contraintes d'unicité, indispensables pour l'argent et l'idempotence |
| File de tâches | BullMQ 6.7 + Redis 7 | cron système, node-cron | Une seule exécution même avec plusieurs instances ; nouvelles tentatives automatiques |
| Validation | Zod 4.6 | Joi, validation manuelle | Messages d'erreur en français, schémas typés |
| Authentification | JWT + cookie httpOnly + bcrypt | Sessions serveur, OAuth | Jeton court en mémoire, renouvellement protégé du JavaScript |
| Reçus | PDFKit 0.20 + qrcode 1.5 | Génération dans le navigateur | Reçu identique pour tous, généré par le serveur |
| Tests | Vitest 5 + Supertest 7 + Chrome piloté par le protocole DevTools | Jest, Playwright | Vitest gère TypeScript nativement ; Chrome déjà installé |
| Conteneurs | Docker, Docker Compose | Installation directe, Kubernetes | Reproductible ; Kubernetes disproportionné pour un prototype |
| IA (facultatif) | Gemini 2.5 Flash via @google/genai | — | Héritée du prototype, déplacée côté serveur |

**Limite technique assumée.** L'interface charge Tailwind CSS depuis un CDN, un héritage du prototype que les auteurs de Tailwind déconseillent en production. La perspective est de compiler Tailwind au moment de la construction de l'interface.

## Chapitre 5 — Coût du projet

### 5.1 Hypothèses de chiffrage

Tableau: Hypothèses de chiffrage
| Hypothèse | Valeur retenue |
|---|---|
| Monnaie | Franc CFA (XOF). Les prix en euros sont convertis à la parité fixe 1 € = 655,957 FCFA ; les prix en dollars au taux de référence de la BCE du 4 décembre 2026, 1 € = 1,0801 $ |
| Date de l'estimation | 6 décembre 2026 (prix hors taxes relevés ce jour-là) ; prix du serveur et de l'option de sauvegarde vérifiés de nouveau le 20 décembre 2026 |
| Environnements | La préproduction tourne sur le même serveur que la production (section 8.4) : pas de coût supplémentaire |
| Période de fonctionnement chiffrée | 12 mois après la mise en service |
| Équipe | Un développeur (l'étudiant) |
| Charge de travail | Non chiffrée en jours : pas de planning daté (section 3.4) et temps de l'étudiant non valorisé |
| Valorisation du travail | Non valorisée : projet personnel ; seules les dépenses réelles et les coûts d'exploitation sont comptés |

Le chiffrage distingue :

- les **dépenses réellement engagées** pour le prototype ;
- le **coût initial** d'une mise en service ;
- le **coût de fonctionnement** sur douze mois.

Aucun poste n'est compté deux fois : les frais Wave sur les encaissements sont payés par le marchand à Wave et ne figurent pas dans le coût de Fayeeku.

### 5.2 Dépenses effectivement engagées

Tableau: Dépenses engagées pour le prototype
| Poste | Montant | Commentaire |
|---|---|---|
| Logiciels et bibliothèques | 0 FCFA | **Dépense nulle** : licences libres (open source) |
| Hébergement | 0 FCFA | **Dépense nulle** : exécution locale uniquement |
| Paiements Wave | 0 FCFA | **Dépense nulle** : mode simulation, pas de compte marchand |
| Outils d'IA | 0 FCFA | **Prestation gratuite ou offerte** : aucun paiement par l'étudiant ; cela ne veut pas dire que leur usage ne consomme aucune ressource (section 8.5) |
| Matériel | 0 FCFA | **Bien existant, non amorti** : ordinateur personnel |
| Temps de travail | Non chiffré | **Temps non valorisé** : projet personnel (section 5.1) |
| **Total engagé** | **0 FCFA** | |

### 5.3 Coût initial

Les prix ci-dessous ont été relevés le 6 décembre 2026 (voir la webographie) : sur le site du fournisseur pour le serveur, les sauvegardes, GitHub et Let's Encrypt ; sur un relevé tiers des tarifs du registraire Cloudflare (cfdomainpricing.com) pour le nom de domaine. Le temps de l'étudiant n'étant pas valorisé, le coût initial se réduit à l'enregistrement du nom de domaine.

Tableau: Coût initial de mise en service
| Poste | Base de calcul | Quantité | Unité | Coût unitaire | Sous-total | Source du prix |
|---|---|---|---|---|---|---|
| Conception, développement, tests, documentation | Temps de l'étudiant | — | jour | Non valorisé | 0 FCFA | Choix du projet (section 5.1) |
| Nom de domaine en .com (première année) | 1 domaine | 1 | an | 10,46 $ ≈ 6 352 FCFA | 6 352 FCFA | Tarifs du registraire Cloudflare, relevés par cfdomainpricing.com |
| Installation du serveur | Temps de l'étudiant | — | heure | Non valorisé | 0 FCFA | Section 8.3 |
| **Total coût initial** | | | | | **6 352 FCFA** | |

### 5.4 Coût de fonctionnement sur douze mois

Le dimensionnement retenu est celui de l'architecture cible du chapitre 8 : un serveur virtuel de 2 processeurs virtuels, 4 Go de mémoire et 80 Go de disque. L'offre **Hetzner CPX22** correspond exactement à ce dimensionnement (2 vCPU AMD, 4 Go, 80 Go NVMe, 20 To de trafic) : 16,99 € HT par mois dans la région d'Helsinki. Les 6 et 20 décembre 2026, le site l'indiquait « momentanément indisponible » ; le prix est donc à confirmer au moment de la commande. Les mesures du chapitre 7 montrent que le prototype est loin de saturer une telle machine. Cela reste à confirmer sous une charge réelle.

Tableau: Coût de fonctionnement sur 12 mois
| Poste | Base de calcul | Quantité | Unité | Coût unitaire | Sous-total | Source du prix |
|---|---|---|---|---|---|---|
| Serveur virtuel Hetzner CPX22 (2 vCPU, 4 Go, 80 Go) | Abonnement mensuel | 12 | mois | 16,99 € ≈ 11 145 FCFA | 133 737 FCFA | hetzner.com/cloud/regular-performance |
| Sauvegardes automatiques hors serveur (7 copies quotidiennes) | Option mensuelle, prix lié au serveur : 20 % de son prix (hypothèse, voir ci-dessous) | 12 | mois | 3,398 € ≈ 2 229 FCFA | 26 747 FCFA | hetzner.com/cloud/regular-performance |
| Nom de domaine (renouvellement) | 1 domaine | 0 | an | 10,46 $ | 0 FCFA | Première année comptée dans le coût initial |
| Certificat HTTPS | Let's Encrypt | 1 | — | 0 | 0 FCFA | letsencrypt.org : certificats gratuits |
| GitHub (dépôt, Actions, registre d'images) | Offre gratuite : 2 000 minutes d'Actions par mois, 500 Mo de stockage de paquets | 12 | mois | 0 | 0 FCFA | github.com/pricing |
| API Gemini (facultative) | Non activée dans le chiffrage de base | 0 | appel | — | 0 FCFA | Voir le paragraphe ci-dessous |
| Imprévus | 10 % des postes précédents | 1 | — | — | 16 048 FCFA | Hypothèse de prudence |
| **Total fonctionnement sur 12 mois** | | | | | **176 532 FCFA** | soit environ 14 711 FCFA par mois |

**Prix des sauvegardes.** Hetzner affiche un prix « lié au serveur, à partir de 1,098 € » par mois, sans préciser le calcul. La version de prélecture retenait ce prix minimal, qui correspond en fait au plus petit serveur (1,098 € = 20 % de 5,49 €). Pour le CPX22, le chiffrage applique la même proportion : 20 % de 16,99 €, soit 3,398 €. C'est une hypothèse de prudence, à confirmer sur le bon de commande.

**Préproduction de démonstration.** La préproduction mise en ligne le 23 décembre 2026 tourne sur un compte AWS au plan gratuit : les 100 $ de crédits offerts aux nouveaux comptes couvrent le serveur pendant la période de soutenance. Aucun paiement n'a été fait. Ce compte se ferme à la fin des crédits ou au bout de six mois : le chiffrage ci-dessus reste celui de la production.

Tous les prix sont hors taxes. Les montants en euros sont convertis à la parité fixe (1 € = 655,957 FCFA) ; le prix du domaine, en dollars, au taux de la BCE du 4 décembre 2026 (1 € = 1,0801 $). Les frais Wave payés par les marchands sur leurs encaissements ne figurent pas dans ce tableau : ils ne sont pas à la charge de Fayeeku.

**Coût de l'IA.** Le coût du pipeline agentique fait partie du chiffrage. Pendant le développement, aucune dépense n'a été faite par l'étudiant : les outils d'IA utilisés (Google AI Studio, Claude Code) n'ont fait l'objet d'aucun abonnement payé par lui. En production, l'analyse du tableau de bord par Gemini est facultative et désactivée sans clé (EF-13). Le modèle utilisé par le code, Gemini 2.5 Flash, n'apparaissait plus sur la page de tarifs de Google consultée le 6 décembre 2026 : ce poste est donc laissé à zéro, et le modèle devra être mis à jour avant toute activation.

### 5.4 bis Synthèse du budget

Tableau: Synthèse du budget de la première année
| Élément | Montant |
|---|---|
| Dépenses engagées pour le prototype | 0 FCFA |
| Coût initial (nom de domaine, première année) | 6 352 FCFA |
| Fonctionnement sur 12 mois (serveur, sauvegardes, imprévus) | 176 532 FCFA |
| **Total de la première année** | **182 884 FCFA** |

Ce total n'est pas un coût économique complet : il exclut le temps de l'étudiant, le support, l'acquisition des clients, les taxes et l'activation éventuelle de l'API Gemini. La version de prélecture annonçait 156 618 FCFA de fonctionnement : l'écart vient uniquement du prix des sauvegardes, corrigé ci-dessus.

### 5.5 Viabilité et modèle de revenus

Le site de présentation de Fayeeku affiche trois formules mensuelles : 4 900, 12 900 et 24 900 FCFA, plus une commission de 1,5 % par encaissement. Ces tarifs, apparus dans le prototype, ont été **retenus par l'étudiant** : la formule Basic (4 900 FCFA) vise les indépendants et les petits coachs, Pro (12 900 FCFA) les structures moyennes, Business (24 900 FCFA) les structures plus complexes. Ils restent à confronter aux marchands lors de l'enquête prévue.

**Point d'attention.** Dans l'architecture retenue, l'argent va directement sur le compte du marchand. Fayeeku ne peut donc pas prélever lui-même sa commission de 1,5 %. Deux options existent :

- la facturer au marchand chaque mois ;
- adopter un modèle d'abonnement seul.

La « commission théorique » affichée dans la console d'administration est un calcul indicatif, limité aux paiements Wave et Orange Money. Ce n'est pas un revenu encaissé.

**Seuil de couverture des charges.** Le coût de fonctionnement est d'environ 14 711 FCFA par mois (176 532 FCFA sur douze mois). Il est couvert par :

- **4 abonnés à la formule Basic** (4 × 4 900 = 19 600 FCFA par mois ; 3 abonnés, soit 14 700 FCFA, ne suffisent pas) ;
- ou **2 abonnés Pro** (25 800 FCFA par mois) ;
- ou **1 abonné Business** (24 900 FCFA par mois).

Ce seuil n'est pas une rentabilité : il couvre seulement les charges retenues ci-dessus. Il est très bas pour deux raisons : le temps de l'étudiant n'est pas valorisé, et la commission de 1,5 % n'est pas comptée, puisqu'elle ne peut pas être prélevée automatiquement. Il ne tient pas compte de l'acquisition des clients ni du support, qui deviendraient les premiers postes de coût à mesure que le nombre de marchands augmente.
