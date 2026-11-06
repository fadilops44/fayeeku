# Spécification des exigences — Fayeeku

> Document de travail pour le chapitre 2 du mémoire (« Analyse des besoins et spécifications »).
> **À compléter par l'étudiant** : la partie « recueil des besoins » (entretiens, questionnaires, observations)
> doit décrire la collecte réellement menée. Les exigences ci-dessous découlent de l'analyse du prototype
> initial, de la documentation des opérateurs et des choix de conception ; elles doivent être confrontées
> aux besoins recueillis sur le terrain et ajustées si nécessaire.

## 1. Acteurs

| Acteur | Description |
|---|---|
| Marchand (gérant) | Entreprise qui encaisse des paiements récurrents : école, centre de formation, salle de sport, association. |
| Membre | Client du marchand, qui paie par Wave ou Orange Money depuis son téléphone. N'a pas de compte Fayeeku. |
| Administrateur | Exploitant de la plateforme Fayeeku. |
| Fournisseur de paiement | Wave (API Checkout) ; Orange Money prévu ; simulateur intégré pour la démonstration. |
| Planificateur | Tâche automatique horaire (BullMQ) qui crée les échéances et prépare les relances. |

## 2. Contrainte structurante issue de l'étude des opérateurs

L'API Checkout de Wave ne permet pas de débiter un client sans son action : chaque paiement est validé par le
client dans son application, dans une session valable 30 minutes ([documentation Wave Checkout](https://docs.wave.com/checkout)).
Aucune source officielle consultée n'indique de prélèvement automatique chez Orange Money Sénégal.
**Conséquence :** Fayeeku n'automatise pas le débit, mais tout ce qui l'entoure — calendrier, liens de paiement,
rappels, suivi et suspension.

## 3. Exigences fonctionnelles

Priorités (méthode MoSCoW) : **M** = indispensable, **S** = importante, **C** = souhaitable.

| Id | Exigence | Prio. | Critère d'acceptation mesurable |
|---|---|---|---|
| EF-01 | Un marchand s'inscrit, se connecte, se déconnecte ; sa session reste ouverte quand il recharge la page. | M | Mot de passe d'au moins 8 caractères ; message identique que l'email existe ou non ; session restaurée après rechargement ; plus de session après déconnexion. |
| EF-02 | Le marchand gère ses membres : ajout, modification, désactivation, import d'un fichier CSV. | M | Nom (≥ 2 caractères) et téléphone (≥ 9 chiffres) obligatoires ; import de 1 à 1 000 lignes ; un fichier invalide n'importe rien. |
| EF-03 | Le marchand crée un plan de paiement (motif, montant, fréquence, date de début et de fin) et y inscrit des membres ; chaque membre obtient un lien de paiement personnel et permanent. | M | Fréquences : unique, quotidienne, hebdomadaire, mensuelle, trimestrielle, annuelle, personnalisée ; création refusée sans membre ; un lien distinct par membre ; échéance de fin de mois correcte (31 janv. → 28/29 févr. → 31 mars). |
| EF-04 | Le membre ouvre son lien sans compte et voit ce qu'il doit payer. | M | Page affichée sans connexion ; montant, motif et date de l'échéance la plus ancienne non payée ; aucune donnée personnelle (téléphone, email) dans la réponse. |
| EF-05 | Le membre paie par Wave (réel) ou par le simulateur, puis revient sur la page qui confirme le paiement. | M | Redirection vers le fournisseur ; deux clics successifs ne créent pas deux sessions ; confirmation affichée au retour. |
| EF-06 | À réception de la confirmation du fournisseur, l'échéance est marquée payée, le marchand est notifié et un reçu est préparé. | M | Échéance « payée » ; notification « Paiement reçu » ; reçu WhatsApp préparé ; paiement visible chez le marchand sans recharger (≤ 20 s). |
| EF-07 | Le système prépare automatiquement des rappels WhatsApp à J-2, J-1, le jour J, puis trois relances (J+6 h, J+1, J+2) ; le marchand les envoie d'un clic. | M | Chaque étape préparée une seule fois ; après une interruption, une seule relance (la plus récente) ; lien wa.me au format international. |
| EF-08 | Une échéance impayée entraîne la suspension de l'inscription ; un paiement tardif la réactive. | S | Suspension à partir de J+3, et au moins 24 h après la dernière relance ; réactivation dès qu'il n'y a plus d'impayé ; cycle exécuté chaque heure et sans doublon. |
| EF-09 | Le tableau de bord présente les encaissements, les retards et les membres. | S | Indicateurs calculés sur les données réelles (aucune valeur écrite en dur) ; chaque versement compté à sa date, même partiel ; montants en retard et à venir = reste à payer. |
| EF-10 | Le marchand consulte l'historique de toutes les actions et l'exporte. | S | Connexions, paiements, relances, modifications tracés avec date et auteur ; export CSV lisible dans Excel. |
| EF-11 | L'administrateur supervise la plateforme : volume, marchands, suspension, cycle à date simulée (démonstration). | S | Statistiques calculées ; un marchand suspendu ne peut plus se connecter ; date simulée refusée si l'option est désactivée. |
| EF-12 | Le marchand gère son profil, son logo, son mot de passe et ses clés Wave. | S | Clés chiffrées en base et jamais réaffichées ; ancien mot de passe exigé pour en changer. |
| EF-13 | Une analyse du tableau de bord par IA (Gemini) est proposée. | C | Appel côté serveur uniquement ; seuls des agrégats anonymes sont envoyés ; désactivée sans clé. |
| EF-14 | Le marchand enregistre un paiement en espèces reçu au guichet, total ou partiel. | S | Montant jamais supérieur au reste à payer ; échéance payée quand elle est soldée ; inscription suspendue réactivée ; auteur de la saisie tracé ; reçu WhatsApp préparé. |
| EF-15 | Chaque paiement réussi donne un reçu PDF vérifiable par QR code. | S | Reçu accessible par un jeton aléatoire ; le QR code ouvre la page de vérification ; jeton inconnu → « reçu introuvable » ; aucun téléphone affiché ; mention « démonstration » pour un paiement simulé. |
| EF-16 | Un plan peut autoriser le paiement d'une échéance en plusieurs fois. | S | Option par plan ; versement minimum 1 000 FCFA, maximum le reste dû ; relances sur le reste ; suspension levée seulement quand l'échéance est soldée. |
| EF-17 | Le marchand annule un encaissement en espèces saisi par erreur. | S | Motif obligatoire ; paiement conservé (jamais supprimé) et tracé dans l'historique ; échéance de nouveau à payer ; reçu marqué « annulé » ; un paiement Wave ou Orange Money ne s'annule pas ainsi. |

## 4. Exigences non fonctionnelles

| Id | Exigence | Prio. | Critère d'acceptation mesurable |
|---|---|---|---|
| ENF-SEC-01 | Authentification robuste. | M | Mots de passe hachés (bcrypt, coût 12) ; jeton d'accès de 15 min ; jeton de renouvellement en cookie httpOnly, tourné à chaque usage, réutilisation détectée. |
| ENF-SEC-02 | Cloisonnement des marchands. | M | Un marchand ne peut lire ni modifier aucune donnée d'un autre (réponse 404) ; routes admin interdites aux marchands (403). |
| ENF-SEC-03 | Notifications de paiement authentifiées et idempotentes. | M | Signature HMAC-SHA256 vérifiée sur le corps brut, à temps constant ; notification de plus de 5 min refusée ; un même événement appliqué une seule fois ; montant et fournisseur contrôlés. |
| ENF-SEC-04 | Protection des secrets. | M | Aucun secret dans le dépôt ni dans le code du navigateur ; clés Wave chiffrées en AES-256-GCM ; configuration validée au démarrage. |
| ENF-SEC-05 | Limitation des abus. | S | Connexion : blocage après 10 échecs en 15 min par adresse IP ; page publique de paiement : 60 requêtes par minute et par IP. |
| ENF-PERF-01 | Temps de réponse. | S | p95 < 200 ms pour les pages principales de l'API, mesuré sur le prototype (10 requêtes simultanées). |
| ENF-DISPO-01 | Exploitation et reprise. | S | Contrôle de santé (`/api/health`) ; redémarrage automatique des conteneurs ; sauvegarde restaurable avec des données identiques. |
| ENF-ERGO-01 | Utilisable sur téléphone, en français. | S | Page de paiement sans défilement horizontal à 390 px de large ; tous les messages en français. |
| ENF-QUAL-01 | Qualité vérifiée automatiquement. | S | Vérification des types, tests automatisés et parcours de bout en bout exécutables par une commande ; aucune erreur JavaScript pendant le parcours. |
| ENF-HON-01 | Aucune information trompeuse. | M | Aucun chiffre de clientèle, témoignage ou certification inventé ; le mode démonstration est signalé sur chaque paiement simulé. |

## 5. Périmètre du prototype

| Inclus et opérationnel | Simulé | Hors périmètre (perspectives) |
|---|---|---|
| Tout EF-01 à EF-12 ; Wave Checkout (code complet) | Paiements en mode démonstration (simulateur au format Wave) ; Orange Money | Envoi WhatsApp automatique (API WhatsApp Business) ; KYC des marchands ; plusieurs utilisateurs par marchand ; facturation de l'abonnement Fayeeku lui-même ; remboursements |

**Limite à signaler :** l'intégration Wave réelle n'a pas pu être testée de bout en bout, faute de compte Wave Business
et de clé d'API (voir le plan de tests).
