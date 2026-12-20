# Introduction générale

**Contexte.** Au Sénégal, le paiement mobile fait partie du quotidien. Des services comme Wave et Orange Money permettent d'envoyer et de recevoir de l'argent depuis un téléphone, sans compte bancaire. Selon la BCEAO, le Sénégal comptait fin 2024 **42 579 300 comptes de monnaie électronique ouverts**, dont **14 648 818 actifs** (au moins une opération dans les 90 derniers jours). Ces comptes ont réalisé près de **2,9 milliards de transactions** en 2024, soit 24,1 % des transactions de l'Union, pour une valeur de 48 487 milliards de FCFA. **412 172 commerces** y étaient inscrits pour recevoir des paiements marchands (BCEAO, *Rapport annuel sur l'évolution des services financiers numériques dans l'UEMOA — année 2024*, annexe 2, consulté le 6 décembre 2026). Dans le même temps, de nombreuses structures vivent de paiements **récurrents** : frais de scolarité mensuels d'une école privée, frais de formation, abonnements d'une salle de sport, cotisations d'une association. Pour ces structures, le paiement mobile est devenu un moyen d'encaissement parmi d'autres, avec les espèces au guichet.

**Origine du projet.** L'idée de Fayeeku est née d'une situation observée de près. Un proche de l'auteur vend des abonnements de télévision par internet (IPTV) et compte de nombreux clients, qui paient chaque mois. Pour lui, deux tâches prenaient un temps croissant :

- relancer chaque client avant ou après la fin de son abonnement ;
- garder une trace fiable de qui avait payé, quand et par quel moyen.

Cette difficulté n'est pas propre à ce secteur. Toute structure qui encaisse des paiements récurrents auprès de nombreux clients la rencontre. D'où l'idée d'une solution commune à plusieurs secteurs.

**Problème observé.** Encaisser un paiement isolé est simple. Encaisser chaque mois les paiements de dizaines ou de centaines de membres l'est beaucoup moins. Il faut savoir qui doit payer quoi et quand, rappeler les retardataires sans en oublier, distinguer ceux qui ont payé par Wave de ceux qui ont payé en espèces, et décider quoi faire des impayés. Ce suivi repose souvent sur des cahiers, des fichiers Excel et des messages WhatsApp envoyés un par un. Ce constat a été observé chez le vendeur d'abonnements IPTV à l'origine du projet. Pour les autres secteurs visés, il reste une hypothèse à confirmer par une enquête plus large (chapitre 2).

Une contrainte technique rend le problème plus difficile qu'il n'y paraît. Dans le monde de la carte bancaire, l'abonnement se règle par **prélèvement automatique** : le client autorise une fois, puis il est débité à chaque échéance. L'étude de la documentation officielle de l'API Wave Checkout montre que ce modèle n'est pas disponible : chaque paiement doit être validé par le client dans son application, dans une session valable trente minutes (Wave, documentation Checkout, consultée le 6 novembre 2026). Aucune source officielle consultée n'indique de prélèvement automatique chez Orange Money Sénégal.

**Question centrale.** Ce travail cherche donc à répondre à la question suivante :

> Comment permettre à une petite structure sénégalaise de suivre et d'encaisser des paiements récurrents par paiement mobile de façon fiable, alors que les opérateurs n'offrent pas de prélèvement automatique ?

**Objectif général.** Concevoir, réaliser et valider une plateforme en ligne qui automatise tout ce qui entoure le paiement : le calendrier, les liens de paiement, les rappels, le suivi et les conséquences des impayés. Le membre garde la validation de chaque paiement, et le marchand reçoit l'argent directement sur son propre compte.

**Objectifs spécifiques.** Chaque objectif est relié aux exigences du chapitre 2 et vérifié par les tests du chapitre 7.

Tableau: Objectifs spécifiques et critères d'évaluation
| Id | Objectif spécifique | Critère d'évaluation | Exigences |
|---|---|---|---|
| OS-1 | Permettre au marchand de définir ses membres et ses plans de paiement, et générer automatiquement les échéances | Échéances créées à la bonne date, sans doublon, y compris en fin de mois | EF-02, EF-03, EF-08 |
| OS-2 | Donner à chaque membre un lien de paiement personnel, utilisable sans compte, et enregistrer le paiement de façon sûre | Paiement de bout en bout réussi ; notification de paiement signée et appliquée une seule fois | EF-04 à EF-06, ENF-SEC-03 |
| OS-3 | Préparer les rappels au bon moment et gérer les impayés | Rappels J-2 à J+2 préparés une seule fois ; suspension jamais sans relance de retard déclarée envoyée depuis 24 h ; réactivation après paiement | EF-07, EF-08 |
| OS-4 | Couvrir les situations réelles du terrain : espèces, paiement en plusieurs fois, preuve de paiement | Encaissement en espèces, reçu vérifiable, versements partiels, annulation tracée | EF-14 à EF-17 |
| OS-5 | Offrir une solution sûre, testée et déployable | Exigences de sécurité vérifiées par des tests ; p95 < 200 ms ; restauration réussie ; image Docker fonctionnelle | ENF-SEC-01 à 05, ENF-PERF-01, ENF-DISPO-01 |

**Périmètre.** Le travail couvre l'espace du marchand, la page de paiement du membre, la console d'administration de la plateforme, le serveur, la base de données, les tâches automatiques, les tests et la préparation au déploiement. Il ne couvre pas l'envoi automatique de messages par l'API WhatsApp Business, la vérification d'identité des marchands (KYC) ni la facturation de Fayeeku à ses propres clients. Ces points sont présentés en perspectives.

**Résultats attendus et résultats obtenus.** Le résultat attendu était une application utilisable par un marchand réel, avec de vrais paiements Wave. Le résultat obtenu est une application complète et testée dont les paiements fonctionnent en **mode démonstration**. Ce mode repose sur un simulateur qui reproduit le format des notifications décrit dans la documentation Wave ; la conformité au service réel n'est pas vérifiée. Le code de l'intégration Wave réelle est écrit d'après la documentation officielle, mais il n'a pas pu être testé faute de compte marchand. Cet écart est signalé à chaque fois qu'il est pertinent.

**Démarche.** Le projet a suivi une démarche itérative en quatre temps :

1. Analyse critique d'un prototype d'interface généré par IA.
2. Étude des contraintes des opérateurs et spécification des exigences.
3. Conception, puis réalisation par incréments enregistrés dans Git, chacun vérifié par des tests.
4. Validation et préparation du déploiement.

Les outils d'IA utilisés, leur rôle et les contrôles appliqués sont décrits au chapitre 8 (section 8.5) et en annexe.

**Plan.** Le mémoire est organisé en trois parties :

- La **première partie** présente le cadre du projet et le contexte d'étude (chapitre 1), puis l'analyse des besoins et les spécifications (chapitre 2).
- La **deuxième partie** traite du pilotage du projet (chapitre 3), de la conception fonctionnelle et technique (chapitre 4) et du coût (chapitre 5).
- La **troisième partie** décrit la réalisation (chapitre 6), les tests et la validation (chapitre 7), puis le déploiement, l'intégration et la livraison continues, et le pipeline agentique (chapitre 8).
