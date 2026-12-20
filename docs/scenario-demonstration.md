# Scénario de démonstration pour la soutenance — Fayeeku

Durée visée : 8 à 10 minutes. Chaque étape est reliée à une exigence.

## Avant la soutenance (la veille, puis 30 min avant)

1. `docker compose up -d db redis` puis `npm run db:seed` **sur une base de démonstration**, jamais sur une base
   contenant de vraies données (données fraîches, dates recalculées par rapport au jour J).
1 bis. **QR code et liens depuis un second téléphone :** le téléphone et l'ordinateur sur le même réseau Wi-Fi (ou
   le partage de connexion du téléphone). Relever l'adresse de l'ordinateur (`ipconfig getifaddr en0`), puis dans
   `.env` : `APP_URL=http://<adresse>:3010`, et lancer l'interface avec `npm run dev:web -- --host 0.0.0.0`
   (l'API reste derrière le proxy de Vite). Vérifier la veille, depuis le téléphone, l'ouverture d'un lien de
   paiement et le scan d'un QR de reçu. Sans réseau commun : montrer la page du reçu sur l'ordinateur.
2. `npm run dev`, puis vérifier http://127.0.0.1:3010.
3. Lancer le parcours automatique une fois : `node --env-file=.env tests/e2e/parcours.mjs` (doit afficher 21/21),
   puis **relancer `npm run db:seed`** pour repartir de données propres.
4. Ouvrir deux fenêtres de navigateur : une « marchand », une en navigation privée « membre ».
5. **Solution de secours** : la vidéo de présentation enregistrée le 18 décembre 2026 (11 min 24, toutes les
   fonctionnalités, données fictives) et les captures datées de `docs/preuves/`.

## Déroulé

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

## Questions probables du jury et éléments de réponse

| Question | Réponse appuyée sur |
|---|---|
| « Pourquoi ne pas prélever automatiquement ? » | Documentation Wave Checkout : validation du client obligatoire ; dossier technique § 2 |
| « Qui détient l'argent ? » | Le marchand, sur son compte Wave ; Fayeeku ne détient aucun fonds |
| « Et si Wave envoie deux fois la même notification ? » | Identifiant d'événement unique + transaction SQL ; test T-16 |
| « Et si quelqu'un falsifie une notification ? » | Signature HMAC sur le corps brut, à temps constant, âge < 5 min ; tests T-16, T-17 |
| « Le paiement Wave réel fonctionne-t-il ? » | Code conforme à la documentation, **non testé** faute de compte marchand : limite assumée (T-37) |
| « Qu'a fait l'IA, qu'avez-vous fait ? » | Journal d'IA, historique Git (commits marqués), déclaration |
| « Et si deux paiements arrivent en même temps sur la même échéance ? » | Verrou de ligne (`SELECT … FOR UPDATE`) dans `settleInvoice` ; surplus signalé « Trop-perçu » |
| « Un reçu peut-il être falsifié ? » | Le PDF n'est qu'une copie : la preuve est la page du QR code, servie par Fayeeku à partir d'un jeton aléatoire de 128 bits ; test T-44 |
