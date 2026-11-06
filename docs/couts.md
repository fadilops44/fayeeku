# Coût du projet — base de chiffrage

> Pour le chapitre 5 du mémoire. **Les prix unitaires sont à relever par l'étudiant** sur les sites des
> fournisseurs, avec la date de consultation, et à citer en webographie (le canevas interdit de référencer
> une source non consultée). Ce document fixe la structure, les hypothèses et les quantités.

## 1. Hypothèses

| Hypothèse | Valeur retenue |
|---|---|
| Monnaie | Franc CFA (XOF) ; conversion des prix en euros ou dollars au taux du jour de l'estimation (1 € = 655,957 FCFA, parité fixe) |
| Date de l'estimation | À indiquer |
| Période de fonctionnement chiffrée | 12 mois après la mise en service |
| Équipe | À indiquer (rôles et nombre de personnes) |
| Charge de travail | À reconstituer à partir de l'historique Git et du planning |

## 2. Dépenses effectivement engagées pour le prototype

| Poste | Montant | Commentaire |
|---|---|---|
| Logiciels et bibliothèques | 0 FCFA | Tous open source (voir `package.json`) |
| Hébergement | 0 FCFA | Exécution locale uniquement |
| Paiements Wave | 0 FCFA | Mode simulation, pas de compte marchand |
| Outils d'IA | À indiquer | Abonnements utilisés pendant le projet (Google AI Studio, Claude), si payants |
| Matériel | 0 FCFA (matériel personnel existant) | Ou valorisation de l'amortissement si retenue |

## 3. Coût initial (à compléter)

| Poste | Base de calcul | Quantité | Unité | Coût unitaire | Sous-total | Source du prix |
|---|---|---|---|---|---|---|
| Ressources humaines — développement | Rôle × jours | | jour | | | Grille de référence choisie |
| Ressources humaines — conception, tests, documentation | Rôle × jours | | jour | | | |
| Nom de domaine | 1 domaine | 1 | an | | | Bureau d'enregistrement choisi |
| Mise en place du serveur | Heures d'installation | | heure | | | |
| **Total coût initial** | | | | | | |

## 4. Coût de fonctionnement sur 12 mois (à compléter)

| Poste | Base de calcul | Quantité | Unité | Coût unitaire | Sous-total | Source du prix |
|---|---|---|---|---|---|---|
| Serveur virtuel (2 vCPU, 4 Go de RAM, 80 Go de disque suffisent au prototype) | Abonnement mensuel | 12 | mois | | | Fournisseur choisi |
| Stockage des sauvegardes hors serveur | Go × mois | | Go/mois | | | |
| Nom de domaine (renouvellement) | | 1 | an | | | |
| Certificat HTTPS | Let's Encrypt | 1 | — | 0 | 0 | letsencrypt.org |
| GitHub (dépôt, Actions, GHCR) | Offre gratuite si le quota suffit | 12 | mois | | | github.com/pricing |
| API Gemini (facultatif) | Appels × prix par jeton | | appel | | | ai.google.dev/pricing |
| Frais Wave sur encaissements | % × volume encaissé | | % | | | Contrat Wave Business — à la charge du marchand, pas de Fayeeku |
| Maintenance et aléas | Provision en % du coût initial | | % | | | Hypothèse justifiée |
| **Total fonctionnement 12 mois** | | | | | | |

## 5. Modèle de revenus (pour la discussion de viabilité)

Tarifs affichés sur le site : 4 900, 12 900 et 24 900 FCFA par mois, plus 1,5 % par encaissement.

**Point d'attention :** dans l'architecture retenue, l'argent va directement sur le compte Wave du marchand.
Fayeeku ne peut donc pas prélever automatiquement sa commission de 1,5 % ; il faut la facturer au marchand
(facture mensuelle) ou revoir le modèle (abonnement seul). Le chiffre « commission théorique » de la console
d'administration est un calcul indicatif, pas un revenu encaissé.
