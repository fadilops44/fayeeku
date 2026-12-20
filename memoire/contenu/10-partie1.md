# Partie 1 — Cadre organisationnel et analyse des besoins

Cette première partie situe le projet. Le chapitre 1 présente l'environnement dans lequel il a été mené, les pratiques existantes et les solutions comparables. Le chapitre 2 explique comment les besoins ont été recueillis et les traduit en exigences mesurables, qui serviront de référence à la conception et aux tests.

## Chapitre 1 — Cadre du projet et contexte d'étude

### 1.1 Cadre du projet

#### 1.1.1 Environnement du projet

Fayeeku est un projet de fin de formation mené **individuellement** dans le cadre de la Licence en Génie logiciel de l'École Supérieure Professionnelle (ESP) 221. Il n'est rattaché à aucune entreprise ni à aucun stage. C'est un produit conçu pour être proposé en ligne (SaaS) à toute structure des secteurs visés : écoles et centres de formation, salles de sport, associations.

Le projet est né d'un cas concret, présenté en introduction : un proche qui vend des abonnements de télévision par internet (IPTV) à de nombreux clients avait du mal à les relancer à temps et à suivre leurs paiements. L'idée a ensuite été élargie à un service sénégalais d'encaissement récurrent par Wave et Orange Money, destiné à toutes les structures qui encaissent des frais ou des cotisations de façon régulière. Une première version de l'interface a été produite avec Google AI Studio, un outil de génération de code par IA. Cette version servait de maquette ; le présent travail en fait un produit fonctionnel.

#### 1.1.2 Acteurs et bénéficiaires

Tableau: Acteurs du projet et de la solution
| Acteur | Rôle | Relation avec Fayeeku |
|---|---|---|
| Étudiant | Porteur du projet : analyse, conception, réalisation, tests, rédaction | Concepteur et développeur |
| Encadreur | Suivi méthodologique, validation des choix | Birane Baila WANE, lead développeur Full Stack et architecte logiciel ; premier retour formel attendu à la prélecture |
| Marchand (gérant) | École, centre de formation, salle de sport, association qui encaisse des paiements récurrents | Utilisateur principal, bénéficiaire |
| Membre | Élève, parent, adhérent ou client du marchand ; paie depuis son téléphone | Utilisateur sans compte, bénéficiaire |
| Administrateur de la plateforme | Exploite Fayeeku, supervise les marchands | Utilisateur interne |
| Opérateurs de paiement | Wave (API Checkout), Orange Money | Services externes |
| Outils d'IA | Google AI Studio (prototype), Claude Code (assistance au développement) | Outils, sous contrôle de l'étudiant |

Les **bénéficiaires** sont d'abord les marchands : ils gagnent du temps sur le suivi et réduisent les oublis de paiement. Les membres en bénéficient aussi : ils reçoivent un rappel avant l'échéance, payent en quelques gestes et obtiennent un reçu vérifiable.

#### 1.1.3 Responsabilités

Le projet étant individuel, l'étudiant porte toutes les responsabilités : recueil des besoins, spécification, conception, développement, tests, documentation et soutenance. Les outils d'IA ont produit ou proposé une partie du code et de la documentation. Leur rôle exact est détaillé à la section 8.5 et dans le journal d'usage de l'IA (annexe B). Conformément au canevas, l'étudiant reste responsable de l'exactitude de tout élément remis et doit pouvoir expliquer chaque choix et chaque partie du code.

#### 1.1.4 Contraintes

Tableau: Contraintes du projet
| Contrainte | Description | Conséquence sur le projet |
|---|---|---|
| Délai | Dépôt pour prélecture annoncé le 27 novembre 2026, puis, selon le calendrier communiqué le 20 décembre, version numérique le 23 et version papier le 25 décembre 2026 | Périmètre priorisé (méthode MoSCoW) ; fonctionnalités secondaires reportées en perspectives |
| Budget | Aucun budget engagé pour le prototype | Logiciels libres uniquement, exécution locale, pas d'hébergement payant |
| Accès aux opérateurs | Pas de compte Wave Business ni de clé d'API de production | Simulateur au format Wave pour démontrer et tester ; paiement réel non testé |
| Réglementation | Un service qui détiendrait les fonds de ses clients relèverait de la réglementation des établissements de paiement | Architecture où l'argent va directement sur le compte du marchand (BCEAO, Instruction n° 001-01-2024 du 23 janvier 2024 relative aux services de paiement dans l'UMOA) |
| Données personnelles | Noms et numéros de téléphone de membres | Données fictives pour le développement et la démonstration ; minimisation des données affichées |
| Équipe | Un seul étudiant | Usage encadré d'un agent d'IA ; tests automatisés pour compenser l'absence de relecture par des pairs |

### 1.2 Contexte d'étude

#### 1.2.1 Pratiques existantes

Un seul cas a été observé directement : celui du vendeur d'abonnements IPTV à l'origine du projet (section 2.1). Il compte de nombreux clients qui paient chaque mois. Deux tâches lui prennent un temps croissant : relancer chaque client avant ou après la fin de son abonnement, et garder une trace fiable de qui a payé, quand et par quel moyen. Aucune structure des autres secteurs visés (écoles, salles de sport, associations) n'a encore été interrogée.

Les pratiques ci-dessous constituent les **hypothèses de départ** du projet. Hormis les relances et la traçabilité, observées chez le vendeur IPTV, elles n'ont pas encore été vérifiées sur le terrain :

- le suivi des paiements est tenu dans un cahier ou un tableur ;
- le marchand communique son numéro Wave ou Orange Money, et le membre envoie l'argent par transfert ;
- le marchand rapproche chaque transfert reçu avec le membre concerné, souvent à partir d'une capture d'écran envoyée par WhatsApp ;
- les relances sont faites au cas par cas, par appel ou par message ;
- une partie des paiements se fait encore en espèces, avec un reçu papier.

#### 1.2.2 Limites et enjeux métier

Tableau: Limites des pratiques supposées et enjeux correspondants
| Limite | Enjeu métier |
|---|---|
| Aucune vue d'ensemble « qui doit quoi » | Connaître à tout moment les retards et le montant à recouvrer |
| Relances oubliées ou tardives | Prévenir avant l'échéance plutôt que courir après l'impayé |
| Rapprochement manuel des transferts | Rattacher automatiquement chaque paiement au bon membre et à la bonne échéance |
| Captures d'écran et reçus papier faciles à falsifier | Disposer d'une preuve de paiement vérifiable |
| Décisions sur les impayés prises au cas par cas | Appliquer une règle claire et prévisible (suspension, puis réactivation) |
| Paiements mixtes (mobile et espèces) suivis séparément | Un seul suivi, quel que soit le moyen de paiement |

#### 1.2.3 Contrainte des opérateurs de paiement

L'étude de la documentation des opérateurs a été décisive pour la conception. Selon la documentation officielle de l'API Wave Checkout, un marchand crée une **session de paiement** pour un montant donné. Le client est redirigé vers Wave pour valider le paiement, et la session expire après trente minutes. Wave informe ensuite le marchand du résultat par une notification signée (*webhook*). L'API ne prévoit pas de débit récurrent sans validation du client.

Pour Orange Money Sénégal, aucune documentation officielle d'API marchand n'a pu être consultée. Les sources secondaires trouvées étaient contradictoires. L'intégration Orange Money n'a donc pas été réalisée : elle est **simulée** dans le prototype.

**Conséquence de conception :** puisque le débit automatique est impossible, Fayeeku n'automatise pas le paiement lui-même. Il automatise tout ce qui l'entoure : le calendrier des échéances, le lien de paiement, les rappels, le suivi, les reçus et les conséquences des impayés.

#### 1.2.4 Solutions comparables

Tableau: Comparaison des solutions envisageables (sites officiels consultés le 6 décembre 2026)
| Critère | Tableur + WhatsApp | Wave Business (opérateur) | PayTech (agrégateur local) | Stripe Billing (plateforme internationale) | Fayeeku |
|---|---|---|---|---|---|
| Paiement par Wave / Orange Money | Par transfert manuel | Wave uniquement | Oui : Orange Money, Wave, Free Money, Wizall, E-money, cartes | Non indiqué ; Sénégal absent des pays où l'on peut ouvrir un compte Stripe | Wave (code), Orange Money (simulé) |
| Calendrier d'échéances récurrentes | Manuel | Non indiqué | Non indiqué | Oui (abonnements, factures récurrentes) | Oui |
| Rappels avant et après échéance | Manuels | Non indiqué | Non indiqué | Courriels pour paiements manqués ou en retard | Oui, préparés automatiquement (WhatsApp) |
| Suivi des retards et suspension | Manuel | Non indiqué | Non indiqué | Gestion de l'état des abonnements | Oui |
| Paiements en espèces dans le même suivi | Oui, manuel | Non indiqué | Non indiqué | Non indiqué | Oui |
| Reçu vérifiable | Non | Non indiqué | Reçus imprimés (terminal de paiement) | Factures envoyées au client | Oui (QR code) |
| Coût pour le marchand | Nul | 20 000 FCFA gratuits par jour, puis 1 % (application Business) | 1,5 % à 2 % sur le mobile money selon le chiffre d'affaires (offre e-commerce) | 0,7 % du volume facturé, en plus des frais de paiement | Abonnement de 4 900 à 24 900 FCFA par mois (chapitre 5) |

Sources : wave.com/fr/business, paytech.sn, stripe.com/billing, stripe.com/billing/pricing et stripe.com/global, consultés le 6 décembre 2026. « Non indiqué » signifie que la fonction n'est pas mentionnée sur le site officiel, pas qu'elle n'existe pas. Le site de PayDunya, autre agrégateur sénégalais, n'a pas pu être consulté (accès refusé) : il n'est donc pas comparé.

**Apport du projet.** D'après cette comparaison, aucune des solutions consultées ne réunit, sur son site, les trois éléments suivants, que Fayeeku combine :

- un suivi orienté **échéances**, avec rappels et règles d'impayés, et pas seulement l'encaissement ;
- une adaptation à l'absence de prélèvement automatique, grâce au lien personnel et permanent ;
- un suivi unique des paiements mobiles et des espèces.

#### 1.2.5 Existant technique : le prototype initial

Le projet a démarré d'un prototype d'interface généré avec Google AI Studio, d'environ 5 400 lignes en React et TypeScript. Son analyse a été la première tâche du projet.

Tableau: Constat sur le prototype initial
| Aspect | Constat |
|---|---|
| Serveur et base de données | Inexistants : toutes les données étaient fictives et stockées dans le navigateur |
| Paiement | Simulé dans le navigateur ; aucune intégration avec un opérateur |
| Fiabilité | Quatre défauts bloquants (anomalies A-01 à A-04 du chapitre 7) : plantage à la création d'un plan, identifiants en double, liens impossibles avec certains caractères, paiements jamais visibles dans le tableau de bord |
| Sécurité | Clé d'API d'IA prévue côté navigateur ; aucun contrôle d'accès |
| Contenu | Affirmations non démontrées : chiffres de clientèle, taux de recouvrement, faux témoignage attribué à une entreprise réelle |
| Points forts | Interface soignée et cohérente, réutilisable comme base visuelle |

**Justification du problème à résoudre.** Le prototype montrait l'intention du produit, mais il ne répondait à aucun des enjeux de la section 1.2.2 : rien n'était enregistré, rien n'était vérifié, aucun paiement n'était réel. Le projet consiste donc à concevoir et réaliser le système complet derrière cette interface. Les contenus trompeurs ont été retirés : ils étaient contraires à l'honnêteté attendue d'un travail académique (exigence ENF-HON-01).

## Chapitre 2 — Analyse des besoins et spécifications

### 2.1 Démarche de recueil des besoins

Le recueil auprès des utilisateurs s'est limité à un seul cas :

- **Méthode :** observation et échanges informels, puis présentation de l'application.
- **Participant :** un vendeur d'abonnements de télévision par internet (IPTV), de l'entourage de l'auteur, qui compte de nombreux clients payant chaque mois.
- **Période :** avant le démarrage du prototype (février 2026) pour le constat de départ ; après la réalisation pour la présentation de Fayeeku.
- **Limites :** un seul participant, d'un seul secteur, choisi dans l'entourage de l'auteur. Ce recueil fait naître et confirme le besoin de départ, mais il ne valide pas les besoins des écoles, centres de formation, salles de sport et associations. L'enquête auprès de ces secteurs reste à mener ; le guide d'entretien proposé en annexe I a été préparé à cette fin.

Les sources utilisées en complément du recueil auprès des utilisateurs sont :

- l'**observation informelle à l'origine du projet** : les difficultés de relance et de suivi d'un vendeur d'abonnements IPTV de l'entourage de l'auteur. Ce cas unique a fait naître l'idée, mais il ne suffit pas à valider les besoins des autres secteurs : c'est le rôle du recueil décrit ci-dessus ;

- l'**analyse documentaire** de l'API Wave Checkout (documentation officielle) ;
- l'**analyse critique du prototype initial** (section 1.2.5) ;
- l'**expérimentation** : prototypage et tests successifs, qui ont fait apparaître des besoins non exprimés au départ, comme le paiement en espèces et l'annulation d'une saisie erronée.

### 2.2 Synthèse du recueil

Le cas du vendeur IPTV fait ressortir deux besoins :

- **Relancer à temps**, sans oublier personne, avant et après la fin de chaque abonnement ;
- **Garder une trace fiable** de chaque paiement : qui a payé, quand et par quel moyen.

Tableau: Exigences confrontées au recueil
| Exigences | Situation après le recueil |
|---|---|
| EF-03 (échéances et lien personnel), EF-07 (rappels), EF-08 (suspension et réactivation) | Confirmées par le besoin de relance du vendeur IPTV |
| EF-06 (paiement enregistré), EF-09 (tableau de bord), EF-10 (historique), EF-15 (reçu vérifiable) | Confirmées par le besoin de traçabilité |
| EF-14 (espèces), EF-16 (paiement en plusieurs fois), EF-17 (annulation) | Issues de l'analyse des situations du terrain ; non confirmées par un utilisateur à ce stade |

Tableau: Synthèse des échanges avec le vendeur IPTV (participant anonymisé)
| Élément | Ce qui est établi | Ce qui ne l'est pas |
|---|---|---|
| Premier échange (constat de départ) | Avant le début du prototype, en février 2026 | Date exacte : non consignée |
| Besoins exprimés | Relancer chaque client à temps ; garder une trace fiable de qui a payé, quand et comment | Nombre exact de clients, outils et durée de son suivi actuel : non relevés |
| Présentation de Fayeeku | Après la réalisation, entre le 6 novembre et le 6 décembre 2026 : parcours complet, de la création d'un plan au rappel envoyé au client | Date exacte et compte rendu écrit : non consignés |
| Retour du participant | Le parcours correspond aux deux besoins qu'il avait exprimés | Intention d'utiliser le service, prix acceptable : non demandés |

Cette synthèse a été établie après coup, à partir des souvenirs de l'étudiant : aucun compte rendu écrit n'a été fait au moment des échanges, et les dates exactes ne sont pas connues. Elle ne vaut que pour ce cas : elle confirme EF-03, EF-07, EF-08 et le besoin de traçabilité pour un vendeur d'abonnements, sans rien établir pour les écoles, centres de formation, salles de sport et associations. Pour ces secteurs, le guide d'entretien de l'annexe I reste un **protocole**, pas un résultat.

### 2.3 Utilisateurs et cas d'usage

Tableau: Acteurs du système
| Acteur | Description | Accès |
|---|---|---|
| Marchand (gérant) | Structure qui encaisse des paiements récurrents | Compte avec email et mot de passe |
| Membre | Client du marchand, qui paie par Wave, Orange Money ou en espèces | Aucun compte : lien personnel |
| Administrateur | Exploitant de la plateforme Fayeeku | Compte administrateur |
| Fournisseur de paiement | Wave (API Checkout), Orange Money (prévu), simulateur de démonstration | Notifications signées |
| Planificateur | Tâche automatique horaire qui crée les échéances et prépare les relances | Interne au serveur |

La figure ci-dessous présente les cas d'utilisation retenus. Le marchand est l'acteur principal : il gère ses membres et ses plans, suit les paiements, envoie les relances et encaisse les espèces. Le membre n'a qu'un cas d'usage, payer son échéance, mais c'est le plus critique. Le planificateur est un acteur technique : il déclenche le cycle de facturation sans intervention humaine.

![Diagramme des cas d'utilisation (réalisation personnelle)](docs/uml/export/02-cas-utilisation.png)

### 2.4 Exigences fonctionnelles

Chaque exigence porte un identifiant, une priorité et un critère d'acceptation mesurable. La priorité suit la méthode **MoSCoW** :

- **M** (*must*) : indispensable ;
- **S** (*should*) : importante ;
- **C** (*could*) : souhaitable.

Tableau: Exigences fonctionnelles
| Id | Exigence | Prio. | Critère d'acceptation mesurable |
|---|---|---|---|
| EF-01 | Un marchand s'inscrit, se connecte, se déconnecte ; sa session reste ouverte quand il recharge la page. | M | Mot de passe d'au moins 8 caractères ; message identique que l'email existe ou non ; session restaurée après rechargement ; plus de session après déconnexion. |
| EF-02 | Le marchand gère ses membres : ajout, modification, désactivation, import d'un fichier CSV. | M | Nom (≥ 2 caractères) et téléphone (≥ 9 chiffres) obligatoires ; import de 1 à 1 000 lignes ; un fichier invalide n'importe rien. |
| EF-03 | Le marchand crée un plan de paiement (motif, montant, fréquence, dates de début et de fin) et y inscrit des membres ; chaque membre obtient un lien de paiement personnel et permanent. | M | Fréquences : unique, quotidienne, hebdomadaire, mensuelle, trimestrielle, annuelle, personnalisée ; création refusée sans membre ; un lien distinct par membre ; échéance de fin de mois correcte (31 janv. → 28/29 févr. → 31 mars). |
| EF-04 | Le membre ouvre son lien sans compte et voit ce qu'il doit payer. | M | Page affichée sans connexion ; montant, motif et date de l'échéance la plus ancienne non payée ; aucune donnée personnelle dans la réponse. |
| EF-05 | Le membre paie par Wave (réel) ou par le simulateur, puis revient sur la page qui confirme le paiement. | M | Redirection vers le fournisseur ; deux clics successifs ne créent pas deux sessions ; confirmation affichée au retour. |
| EF-06 | À réception de la confirmation du fournisseur, l'échéance est marquée payée, le marchand est notifié et un reçu est préparé. | M | Échéance « payée » ; notification « Paiement reçu » ; reçu WhatsApp préparé ; paiement visible chez le marchand sans recharger (≤ 20 s). |
| EF-07 | Le système prépare des rappels WhatsApp à J-2, J-1, le jour J, puis trois relances (J+6 h, J+1, J+2) ; le marchand les envoie d'un clic. | M | Chaque étape préparée une seule fois ; après une interruption, une seule relance (la plus récente) ; lien wa.me au format international. |
| EF-08 | Une échéance impayée entraîne la suspension de l'inscription ; un paiement tardif la réactive. | S | Suspension à partir de J+3 et au moins 24 h après la dernière relance ; réactivation dès qu'il n'y a plus d'impayé ; cycle exécuté chaque heure, sans doublon. |
| EF-09 | Le tableau de bord présente les encaissements, les retards et les membres. | S | Indicateurs calculés sur les données réelles ; chaque versement compté à sa date, même partiel ; montants en retard et à venir = reste à payer. |
| EF-10 | Le marchand consulte l'historique de toutes les actions et l'exporte. | S | Connexions, paiements, relances, modifications tracés avec date et auteur ; export CSV lisible dans Excel. |
| EF-11 | L'administrateur supervise la plateforme : volume, marchands, suspension, cycle à date simulée (démonstration). | S | Statistiques calculées ; un marchand suspendu ne peut plus se connecter ; date simulée refusée si l'option est désactivée. |
| EF-12 | Le marchand gère son profil, son logo, son mot de passe et ses clés Wave. | S | Clés chiffrées en base et jamais réaffichées ; ancien mot de passe exigé pour en changer. |
| EF-13 | Une analyse du tableau de bord par IA (Gemini) est proposée. | C | Appel côté serveur uniquement ; seuls des agrégats anonymes sont envoyés ; désactivée sans clé. |
| EF-14 | Le marchand enregistre un paiement en espèces reçu au guichet, total ou partiel. | S | Montant jamais supérieur au reste à payer ; échéance payée quand elle est soldée ; inscription suspendue réactivée ; auteur de la saisie tracé ; reçu préparé. |
| EF-15 | Chaque paiement réussi donne un reçu PDF vérifiable par QR code. | S | Reçu accessible par un jeton aléatoire ; le QR code ouvre la page de vérification ; jeton inconnu → « reçu introuvable » ; aucun téléphone affiché ; mention « démonstration » pour un paiement simulé. |
| EF-16 | Un plan peut autoriser le paiement d'une échéance en plusieurs fois. | S | Option par plan ; versement minimum 1 000 FCFA, maximum le reste dû ; relances sur le reste ; suspension levée seulement quand l'échéance est soldée. |
| EF-17 | Le marchand annule un encaissement en espèces saisi par erreur. | S | Motif obligatoire ; paiement conservé et tracé ; échéance de nouveau à payer ; reçu marqué « annulé » ; un paiement Wave ou Orange Money ne s'annule pas ainsi. |

Les exigences EF-14 à EF-17 ont été ajoutées pendant le projet. Elles ne figuraient ni dans le prototype initial ni dans la première spécification : elles sont apparues en analysant les limites de la solution face aux situations du terrain (paiements au guichet, frais payés en plusieurs fois, besoin de preuve, erreurs de saisie). Le recueil, limité au cas IPTV, ne les confirme pas encore : elles restent à valider auprès des écoles et des associations, où les paiements au guichet sont plus probables.

### 2.5 Exigences non fonctionnelles

Tableau: Exigences non fonctionnelles
| Id | Exigence | Prio. | Critère d'acceptation mesurable |
|---|---|---|---|
| ENF-SEC-01 | Authentification robuste | M | Mots de passe hachés (bcrypt, coût 12) ; jeton d'accès de 15 min ; jeton de renouvellement en cookie httpOnly, renouvelé à chaque usage, réutilisation détectée. |
| ENF-SEC-02 | Cloisonnement des marchands | M | Un marchand ne peut lire ni modifier aucune donnée d'un autre (réponse 404) ; routes d'administration interdites aux marchands (403). |
| ENF-SEC-03 | Notifications de paiement authentifiées et idempotentes | M | Signature HMAC-SHA256 vérifiée sur le corps brut, à temps constant ; notification de plus de 5 min refusée ; un même événement appliqué une seule fois ; montant et fournisseur contrôlés. |
| ENF-SEC-04 | Protection des secrets | M | Aucun secret dans le dépôt ni dans le code du navigateur ; clés Wave chiffrées en AES-256-GCM ; configuration validée au démarrage. |
| ENF-SEC-05 | Limitation des abus | S | Connexion : blocage après 10 échecs en 15 min par adresse IP ; page publique : 60 requêtes par minute et par adresse IP. |
| ENF-PERF-01 | Temps de réponse | S | p95 < 200 ms pour les principales routes de l'API, mesuré sur le prototype avec 10 requêtes simultanées. |
| ENF-DISPO-01 | Exploitation et reprise | S | Contrôle de santé ; redémarrage automatique des conteneurs ; sauvegarde restaurable avec des données identiques. |
| ENF-ERGO-01 | Utilisable sur téléphone, en français | S | Page de paiement sans défilement horizontal à 390 px de large ; tous les messages en français. |
| ENF-QUAL-01 | Qualité vérifiée automatiquement | S | Vérification des types, tests automatisés et parcours complet exécutables par une commande ; aucune erreur JavaScript pendant le parcours. |
| ENF-HON-01 | Aucune information trompeuse | M | Aucun chiffre de clientèle, témoignage ou certification inventé ; le mode démonstration est signalé sur chaque paiement simulé. |

L'exigence ENF-HON-01 est inhabituelle dans une spécification. Elle a été ajoutée parce que le prototype initial affichait des chiffres et un témoignage inventés. Pour un service qui manipule de l'argent, la confiance est une exigence à part entière.

### 2.6 Périmètre retenu pour le prototype

Tableau: Périmètre du prototype
| Réalisé et vérifié par des tests | Écrit mais non testé | Simulé | Hors périmètre (perspectives) |
|---|---|---|---|
| EF-01 à EF-04 et EF-06 à EF-12 ; EF-14 à EF-17 ; EF-05 **en simulation** | Paiement Wave réel (code conforme à la documentation, sans compte marchand) ; analyse IA du tableau de bord (EF-13, sans clé de test) | Paiements en mode démonstration (simulateur au format Wave) ; Orange Money | Envoi WhatsApp automatique (API WhatsApp Business) ; vérification d'identité des marchands ; plusieurs utilisateurs par marchand ; facturation de Fayeeku à ses clients ; remboursements |

### 2.7 Lien entre exigences et tests

Chaque exigence est **reliée** à au moins un cas de test du chapitre 7 ; elle n'est dite **vérifiée** que si ce cas a été exécuté et réussi. La matrice de traçabilité complète figure en annexe C : elle relie chaque exigence au composant qui la réalise, puis aux cas de test. Quatre cas n'ont pas pu être exécutés (T-37 à T-40) : ils sont présentés comme tels et ne sont jamais comptés comme réussis. Ainsi, EF-05 est vérifiée en simulation seulement, et EF-13 n'est pas vérifiée.
