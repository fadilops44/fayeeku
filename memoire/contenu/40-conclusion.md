# Conclusion générale

**Réponse à la question centrale.** Ce travail cherchait comment permettre à une petite structure sénégalaise de suivre et d'encaisser de façon fiable des paiements récurrents par paiement mobile, alors que les opérateurs n'offrent pas de prélèvement automatique. La réponse proposée consiste à automatiser tout ce qui entoure le paiement, et non le paiement lui-même :

- un calendrier d'échéances calculé sans dérive ;
- un lien de paiement personnel et permanent par membre ;
- des rappels préparés au bon moment ;
- une règle d'impayé prévisible, qui ne suspend un membre que 24 h après une relance dont le gérant a déclaré l'envoi ;
- un suivi unique des paiements mobiles et des espèces, avec des reçus vérifiables.

Le membre garde la validation de chaque paiement et l'argent va directement au marchand. Les tests montrent que cette réponse fonctionne de bout en bout, **en mode démonstration**.

Tableau: Bilan des objectifs spécifiques
| Objectif | Résultat | Statut |
|---|---|---|
| OS-1 Membres, plans et échéances automatiques | Échéances exactes, y compris en fin de mois ; aucune en double (T-11, T-23) | Atteint |
| OS-2 Lien de paiement et enregistrement sûr | Paiement de bout en bout réussi avec le simulateur ; notifications signées, appliquées une seule fois (T-13, T-16) | Atteint en démonstration ; **paiement Wave réel non testé** |
| OS-3 Rappels et gestion des impayés | Rappels préparés une seule fois ; suspension seulement après une relance déclarée envoyée ; réactivation (T-18, T-21, T-54 à T-56) | Atteint ; la réception des messages n'est pas vérifiable |
| OS-4 Situations du terrain | Espèces, reçus vérifiables, versements partiels, annulation tracée (T-41 à T-53) | Atteint techniquement ; besoin non encore confirmé par un utilisateur |
| OS-5 Sécurité, tests, déploiement | Exigences de sécurité vérifiées par des tests ; p95 de 122 ms en local ; restauration vérifiée sur le contenu ; image de production testée ; préproduction en ligne, déployée par le pipeline et vérifiée depuis Internet (v1.0.0) | Atteint pour la préproduction ; production réelle pas encore réalisée |

**Écarts.** Trois écarts séparent le résultat obtenu du résultat attendu :

- le paiement Wave réel n'a pas été testé, faute de compte marchand ;
- Orange Money est simulé, faute de documentation officielle accessible ;
- la version en ligne est une préproduction (données fictives, paiements simulés) : la production réelle n'est pas encore ouverte.

Ces écarts tiennent à des dépendances externes et au délai. Ils ne remettent pas en cause la conception : le code Wave suit la documentation officielle, et l'interface commune des fournisseurs permet d'ajouter Orange Money sans modifier le reste du système.

**Limites.**

- Les besoins n'ont été validés qu'auprès d'un seul utilisateur, un vendeur d'abonnements IPTV ; aucune école, salle de sport ou association n'a encore été interrogée.
- La performance a été mesurée sur un petit volume de données.
- Aucun audit de sécurité indépendant n'a été mené.
- Une grande partie du code a été produite avec l'assistance d'un agent d'IA. Cela a permis d'aller beaucoup plus loin dans le délai imparti, mais impose un effort important d'appropriation, que la soutenance devra démontrer.

**Perspectives.** Les perspectives sont classées par priorité.

1. **Passage en production** sur le serveur cible, avec un domaine propre, des sauvegardes programmées, une sonde de disponibilité et l'approbation humaine avant chaque mise en production. La préproduction en ligne depuis le 23 décembre 2026 sert de base : mêmes outils (Terraform, Ansible, pipeline par étiquette de version).
2. **Paiement Wave réel**, avec un compte Wave Business, puis intégration d'Orange Money dès qu'une documentation officielle est accessible.
3. **Envoi automatique des rappels** par l'API WhatsApp Business, qui est payante et soumise à validation, avec un SMS de secours pour les membres sans WhatsApp.
4. **Fonctions envisagées pour le terrain**, à confirmer par l'enquête auprès des marchands :
   - import des membres depuis un fichier Excel ;
   - espace membre regroupant ses échéances et ses reçus ;
   - compte caissier aux droits limités ;
   - remises, bourses et frais de retard ;
   - export comptable mensuel.
5. **Conformité et viabilité :**
   - déclaration auprès de la Commission de protection des données personnelles ;
   - conditions d'utilisation ;
   - vérification réglementaire auprès des autorités compétentes ;
   - choix d'un modèle de facturation compatible avec l'absence de détention de fonds.

**Acquis.** Ce projet m'a d'abord apporté des acquis techniques :

- sécuriser la réception d'une notification de paiement (signature vérifiée, traitement appliqué une seule fois) ;
- protéger les données contre les accès simultanés grâce aux transactions et aux verrous de la base de données ;
- écrire des tests automatisés et les relier aux exigences ;
- conteneuriser une application avec Docker et préparer un pipeline d'intégration et de livraison continues.

Il m'a aussi apporté des acquis de méthode :

- partir d'un besoin réel, observé chez un proche, pour définir un produit ;
- formuler des exigences mesurables et les vérifier une à une ;
- distinguer clairement ce qui est réalisé de ce qui est simulé ;
- utiliser un agent d'IA comme un outil, sous mon contrôle, en vérifiant chacun de ses résultats.

Enfin, le projet m'a montré l'importance de deux points que je soignerai davantage à l'avenir : planifier le travail avec des dates dès le départ, et confronter les besoins à plusieurs utilisateurs avant de développer.
