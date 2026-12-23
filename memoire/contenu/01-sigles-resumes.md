#! Sigles et abréviations

Tableau: Sigles et abréviations utilisés
| Sigle | Signification |
|---|---|
| AES-GCM | *Advanced Encryption Standard — Galois/Counter Mode*, algorithme de chiffrement authentifié |
| API | *Application Programming Interface*, interface de programmation d'une application |
| BCEAO | Banque centrale des États de l'Afrique de l'Ouest |
| BCE | Banque centrale européenne |
| CD | *Continuous Delivery*, livraison continue |
| CDN | *Content Delivery Network*, réseau de diffusion de contenu |
| CDP | Commission de protection des données personnelles (Sénégal) |
| CI | *Continuous Integration*, intégration continue |
| CSP | *Content Security Policy*, politique de sécurité du contenu d'une page web |
| CSV | *Comma-Separated Values*, fichier de données tabulaires |
| E221 | École 221 |
| EF | Exigence fonctionnelle |
| ENF | Exigence non fonctionnelle |
| FCFA | Franc de la Communauté financière africaine (code ISO : XOF) |
| GHCR | *GitHub Container Registry*, registre d'images de conteneurs de GitHub |
| HMAC | *Hash-based Message Authentication Code*, code d'authentification de message |
| HT | Hors taxes |
| HTTP(S) | *HyperText Transfer Protocol (Secure)* |
| IA | Intelligence artificielle |
| JWT | *JSON Web Token*, jeton d'authentification signé |
| MoSCoW | *Must, Should, Could, Won't*, méthode de priorisation des exigences |
| ORM | *Object-Relational Mapping*, correspondance entre objets et tables |
| PDF | *Portable Document Format* |
| QR code | *Quick Response code*, code-barres à deux dimensions |
| SaaS | *Software as a Service*, logiciel accessible en ligne par abonnement |
| UEMOA / UMOA | Union économique et monétaire ouest-africaine / Union monétaire ouest-africaine |
| SQL | *Structured Query Language* |
| UML | *Unified Modeling Language*, langage de modélisation unifié |
| VPS | *Virtual Private Server*, serveur virtuel |
| p95 | 95ᵉ centile : valeur sous laquelle se trouvent 95 % des mesures |

#! Résumé

Au Sénégal, de nombreuses structures (écoles, centres de formation, salles de sport, associations, consultants) encaissent chaque mois des frais ou des cotisations. L'idée du projet est née d'un cas concret : un proche, qui vend des abonnements de télévision par internet (IPTV) à de nombreux clients, peinait à relancer chacun à temps et à garder une trace fiable de qui avait payé. Fin 2024, le Sénégal comptait plus de 42 millions de comptes de monnaie électronique, dont 14,6 millions actifs (BCEAO). Le paiement mobile, avec Wave et Orange Money, est devenu courant. Pourtant, le suivi de ces paiements reste souvent manuel : relances au cas par cas, retards découverts tardivement, rapprochements fastidieux. Une difficulté technique s'ajoute : l'API Wave Checkout, la seule documentation officielle consultée, ne permet pas de débiter un client sans son accord à chaque paiement.

Ce mémoire présente **Fayeeku**, une plateforme en ligne (SaaS) qui automatise tout ce qui entoure le paiement, sans prélèvement automatique : le calendrier des échéances, un lien de paiement personnel par membre, des rappels WhatsApp préparés au bon moment, la suspension puis la réactivation des inscriptions impayées, des reçus vérifiables par QR code, le paiement en espèces et le paiement en plusieurs fois. L'argent est versé directement sur le compte du marchand : Fayeeku ne détient jamais de fonds.

La démarche est itérative. Un prototype d'interface généré par IA a d'abord été analysé : il ne contenait aucun serveur et présentait des défauts bloquants. Les exigences ont ensuite été spécifiées et priorisées, puis l'architecture conçue : React, Express en TypeScript, PostgreSQL, Redis et Docker. Le serveur, les paiements signés, le cycle de facturation et les tests ont été développés avec l'assistance d'un agent d'IA, sous contrôle humain. Une préproduction est en ligne sur AWS : l'infrastructure est créée par Terraform, le serveur configuré par Ansible, et chaque version étiquetée est déployée automatiquement par le pipeline CI/CD, puis vérifiée depuis Internet.

Résultats : 65 cas de recette définis, dont 61 exécutés et réussis ; ils s'appuient sur 66 tests automatisés, un parcours de 21 vérifications dans un navigateur, des mesures de performance (95 % des réponses en moins de 125 ms, en local) et un test de restauration vérifié sur le contenu de la base. Un membre n'est suspendu qu'après une relance dont le gérant a déclaré l'envoi. Limites : le paiement Wave réel n'a pas été testé faute de compte marchand, Orange Money est simulé, et la version en ligne est une préproduction avec des données fictives : la production réelle reste à faire. Le recueil des besoins se limite au cas du vendeur d'abonnements IPTV à l'origine du projet : il confirme le besoin de relances et de traçabilité, mais reste à élargir aux autres secteurs visés.

**Mots clés :** paiement mobile ; encaissement récurrent ; SaaS ; Wave ; génie logiciel.

#! Abstract

In Senegal, many organisations (schools, training centres, gyms, associations, consultants) collect monthly fees or membership dues. The idea for the project came from a real case: an acquaintance who sells internet TV (IPTV) subscriptions to many customers struggled to remind each of them on time and to keep a reliable record of who had paid. At the end of 2024, Senegal had more than 42 million electronic money accounts, 14.6 million of which were active (BCEAO). Mobile money, with Wave and Orange Money, has become common. However, tracking these payments is often still done by hand: case-by-case reminders, late payments discovered too late, tedious reconciliation. There is also a technical constraint: the Wave Checkout API, the only official documentation consulted, does not allow a customer to be debited without their approval for each payment.

This thesis presents **Fayeeku**, an online platform (SaaS) that automates everything around the payment itself, without automatic debits: the schedule of instalments, a personal payment link for each member, WhatsApp reminders prepared at the right time, suspension and reactivation of unpaid memberships, receipts that can be verified with a QR code, cash payments and payment in several instalments. Money goes directly to the merchant's account: Fayeeku never holds funds.

The approach is iterative. An AI-generated interface prototype was first analysed: it had no server and contained blocking defects. The requirements were then specified and prioritised, and the architecture designed: React, Express in TypeScript, PostgreSQL, Redis and Docker. The server, signed payment notifications, the billing cycle and the tests were developed with the help of an AI agent, under human supervision. A pre-production environment is online on AWS: the infrastructure is created with Terraform, the server is configured with Ansible, and each tagged version is deployed automatically by the CI/CD pipeline, then checked from the Internet.

Results: 65 acceptance test cases were defined, 61 of which were run and passed; they rely on 66 automated tests, a 21-check browser scenario, performance measurements (95% of responses under 125 ms, locally) and a restore test checked against the database content. A member is only suspended after a reminder that the manager has declared as sent. Limitations: real Wave payments were not tested because no merchant account was available, Orange Money is simulated, and the online version is a pre-production environment with fictitious data: the real production deployment remains to be done. The needs analysis is limited to the IPTV subscription seller who inspired the project: it confirms the need for reminders and traceability, but must be extended to the other target sectors.

**Keywords:** mobile payment; recurring collection; SaaS; Wave; software engineering.
