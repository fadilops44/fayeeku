# Génère memoire/contenu/60-annexes.md à partir des documents du projet (docs/, .github/).
# Usage : python3 memoire/annexes.py   (à relancer quand docs/ change, avant node memoire/build.cjs)
import re, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
docs = R / 'docs'

def table_after(md, heading, nth=0):
    """Lignes du n-ième tableau Markdown qui suit le titre donné."""
    text = (docs / md).read_text()
    start = text.index(heading)
    lines = text[start:].split('\n')
    tables, cur = [], []
    for l in lines[1:]:
        if l.startswith('|'):
            cur.append(l)
        elif cur:
            tables.append(cur); cur = []
            if len(tables) > nth: break
        elif l.startswith('## ') and not tables:
            pass
    if cur: tables.append(cur)
    return clean(tables[nth])

def clean(rows):
    out = []
    for l in rows:
        l = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', l)  # liens → texte
        l = l.replace('✅', 'Réussi').replace('⚪', 'Non exécuté').replace('❌', 'Échec')
        out.append(l)
    return '\n'.join(out)

ci = (R / '.github/workflows/ci.yml').read_text()
ci = re.sub(r'(POSTGRES_PASSWORD:\s*).*', r'\1******', ci)

journal = table_after('journal-ia.md', '## 1. Journal synthétique')
matrice = table_after('plan-de-tests.md', '## 4. Matrice de traçabilité')
tests = table_after('plan-de-tests.md', '## 3. Cas de test')
scenario = table_after('scenario-demonstration.md', '## Déroulé')
questions = table_after('scenario-demonstration.md', '## Questions probables du jury')
prerequis = table_after('guide-installation.md', '## 1. Prérequis')
commandes = table_after('guide-installation.md', '## 4. Commandes utiles')

md = f"""# Annexes

Les annexes sont numérotées par une lettre et appelées dans le texte.

- Annexe A — Déclaration relative à l'usage de l'IA
- Annexe B — Journal synthétique des usages de l'IA
- Annexe C — Matrice de traçabilité des exigences
- Annexe D — Suivi des retours de prélecture
- Annexe E — Plan de tests détaillé
- Annexe F — Guide d'installation et de démarrage
- Annexe G — Scénario de démonstration
- Annexe H — Configuration du pipeline CI/CD (sans secrets)
- Annexe I — Guide d'entretien proposé pour le recueil des besoins

---saut
## Annexe A — Déclaration relative à l'usage de l'IA

**Projet :** Fayeeku — plateforme SaaS de gestion des encaissements récurrents par mobile money

**Étudiant :** Serigne Fallou SECK

Je déclare avoir utilisé les outils suivants :

- **Google AI Studio (Gemini)**, en février et mars 2026, pour générer le prototype initial de l'interface ;
- **Claude Code (modèle Claude Opus 5.5, Anthropic)**, du 31 octobre au 20 décembre 2026, pour l'analyse du prototype, la correction de défauts, l'écriture du serveur, des tests, de la configuration de déploiement, des diagrammes, de la documentation technique, d'une première version de la rédaction de ce mémoire, de la vidéo de présentation et des corrections demandées par la prélecture.

Les parties concernées sont : le code du serveur, des tests et de la configuration de déploiement ; les corrections de l'interface ; la documentation technique du dossier `docs/` et les diagrammes UML ; une première version de tous les chapitres et annexes de ce mémoire, la page de garde, la recherche des sources et des prix (chapitres 1 et 5). Les remerciements, la dédicace et les acquis de la conclusion ont été mis en forme à ma demande, à partir de mes indications (mon encadreur et coach depuis l'Orange Digital Center, ma mère). La mise en forme des sections 2.1 et 2.2 a été faite à partir des informations que j'ai fournies sur le cas du vendeur IPTV ; aucun résultat n'y a été ajouté par l'IA.

J'ai effectué les vérifications suivantes : choix et validation des fonctionnalités proposées ; choix de conception pour les réserves de la prélecture (notamment la règle de suspension) ; essais de l'application dans le navigateur ; présentation de l'application au vendeur IPTV ; relecture du mémoire et corrections (par exemple l'ajout des consultants parmi les structures visées) ; vérification des informations sur l'école et sur mon encadreur.

Les limites constatées sont : des contenus inventés et quatre défauts bloquants dans le prototype de Google AI Studio, retirés ou corrigés ; des erreurs de l'agent (apostrophe non échappée, tests mal écrits, script Word qui a agi sur un autre de mes documents sans en modifier le contenu, prix minimal des sauvegardes retenu à tort) détectées et corrigées ; deux défauts de concurrence trouvés par les tests ajoutés après la prélecture ; des sources secondaires contradictoires sur Orange Money, non retenues.

J'assume la responsabilité du contenu remis et je peux expliquer les méthodes, choix et résultats présentés. Les usages ont été réalisés dans le respect des consignes applicables de l'établissement et de l'encadreur.

**Fait à Dakar, le** 23 décembre 2026

**Nom et signature :** Serigne Fallou SECK …………………………………

---saut
## Annexe B — Journal synthétique des usages de l'IA

Tableau: Journal synthétique des usages de l'IA
{journal}

**Contrôles appliqués aux productions de l'IA :**

- vérification des types, tests automatisés et parcours complet dans un vrai navigateur ;
- faits techniques vérifiés sur la documentation officielle quand elle existe (Wave), ou signalés comme non confirmés (Orange Money) ;
- données uniquement fictives ;
- suppression de toutes les affirmations non démontrées.

Les informations du recueil des besoins (cas du vendeur IPTV) viennent de l'étudiant ; l'IA n'a fait que les mettre en forme.

---saut
## Annexe C — Matrice de traçabilité des exigences

Tableau: Matrice de traçabilité des exigences
{matrice}

---saut
## Annexe D — Suivi des retours de prélecture

Le rapport de prélecture, daté du 16 décembre 2026, a été reçu le 20 décembre 2026. Il formule 15 réserves : R01, R04, R05, R07 et R10 prioritaires (P1), les autres de précision (P2). Les pages citées sont celles de la présente version. Les preuves sont dans le dépôt (`docs/preuves/2026-12-20/`, inventaire dans `docs/preuves/README.md`).

Tableau: Suivi des réserves de la prélecture
| Réserve | Correction apportée | Emplacement | Preuve et statut |
|---|---|---|---|
| R01 (P1) Résultats reproductibles | Dépôt publié avec l'étiquette `memoire-final` ; inventaire des preuves (cas, fichier, date, commande, environnement, version) ; guide d'installation sans adresse fictive | §§ 3.5, 6.5, 7.1 ; annexe F | `docs/preuves/README.md` — dépôt public https://github.com/fadilops44/fayeeku |
| R02 (P2) Décomptes des tests | Trois ensembles distingués (65 cas de recette, 66 tests automatisés, 21 assertions de parcours) ; « reliée » distinguée de « vérifiée » ; EF-05 vérifiée en simulation seulement | §§ 2.6, 2.7, 7.2, 7.7 ; résumés | Traité |
| R03 (P2) Validation du besoin | Synthèse de l'échange avec le vendeur IPTV (périodes connues, dates exactes non consignées) ; limite du cas unique maintenue ; périmètre en quatre colonnes (réalisé, écrit non testé, simulé, hors périmètre), statut exact d'EF-13 | §§ 2.1, 2.2, 2.6 | Traité ; enquête auprès des autres secteurs toujours à mener |
| R04 (P1) Information avant suspension | Code modifié : message préparé, ouvert, envoi déclaré ; suspension seulement 24 h après une relance de retard déclarée envoyée ; garantie reformulée (envoi déclaré, pas lecture) | §§ 4.2.2, 4.2.3, 6.5 ; diagrammes d'états et de séquence | T-21, T-54 à T-56 réussis ; commit `3213a83` |
| R05 (P1) Cas limites des versements | Règles précisées : reste sous le minimum payable, trop-perçu, doublon d'événement distinct d'un double paiement, annulation après réactivation | § 4.2.2 (RM-07 à RM-09) | T-58 à T-61 réussis |
| R06 (P2) Reçu et données publiques | Nom réduit au prénom et à l'initiale sur la page **et** le PDF ; figure refaite (espèces fictives) ; portée de la page de vérification ; QR code depuis un second appareil documenté | § 6.4 ; annexe G | T-65 ; capture du 20 déc. |
| R07 (P1) Résultat de T-31 | Essai refait dans des conditions contrôlées (compteur vide, une adresse) ; test d'intégration ajouté ; limites (redémarrage, adresse partagée, proxy) | §§ 7.3, 7.4 | 60 × 200 puis 10 × 429 ; journal horodaté |
| R08 (P2) Défaillances | Tests de cycles simultanés, notification tardive, renouvellements de session simultanés, cloisonnement des messages ; deux défauts trouvés et corrigés | §§ 7.6, 7.7 | T-57, T-59, T-62 à T-64 ; A-14, A-15 |
| R09 (P2) Restauration et risques acceptés | Comparaison du contenu (empreintes, montants, relations) ; clé de chiffrement conservée à part ; 14 jours, 7 copies et 24 h reliés ; failles restantes identifiées | §§ 4.5, 7.5, 8.3 | 19 contrôles identiques ; audit du 20 déc. |
| R10 (P1) Livraison | Pipeline corrigé : échecs explicites, image testée avant publication, SSH vérifié et erreurs propagées ; déploiement désactivé tant qu'aucun serveur n'existe ; prérequis du serveur décrits | §§ 8.2, 8.4 ; annexe H | Exécution n° 50650306908 réussie le 20 déc. ; déploiement « écrit, non exécuté » (désactivé) |
| R11 (P2) Cible d'exploitation et QR code | Préproduction et proxy (Caddy) retenus ; limite du contrôle de santé ; numéro de test avec accord ; vidéo de secours | §§ 8.1, 8.3 ; annexe G | Vidéo du 18 déc. |
| R12 (P2) Pipeline agentique | Autorisations réelles et limites ; trace d'un cycle complet ; cas d'évaluation définis à l'avance (dont un non exécuté) ; origine des anomalies ; protocole de vérification humaine | § 8.5 | `docs/pipeline-agentique.md` ; trois vérifications manuelles faites par l'étudiant le 22 déc. 2026, toutes conformes (tableau ci-dessous) |
| R13 (P2) Déclaration et identifiants | Déclaration datée et signée ; modèle vérifié sur les commits ; versions relevées par commande | Annexes A et B | `versions.txt` |
| R14 (P2) Budget | Prix des sauvegardes corrigé (20 % du serveur au lieu du prix minimal) ; nature de chaque dépense nulle ; synthèse de la première année (182 884 FCFA) ; seuil de couverture des charges : 4 abonnés Basic | Chapitre 5 | Prix revérifiés le 20 déc. |
| R15 (P2) Sources et mise en page | « Présenté par » sur la couverture ; préambule sur une page ; diagrammes agrandis ; tableau de l'annexe E sur toute la largeur avec en-têtes répétés ; sommaire mis à jour ; références ajoutées ; rappels du canevas retirés | Ensemble du document | Traité |

**Vérifications manuelles faites par l'étudiant, sans l'agent (R12)**

Tableau: Vérifications humaines indépendantes
| Point vérifié | Méthode | Résultat |
|---|---|---|
| Calcul du reste à payer | Échéance de 25 000 FCFA, versement de 10 000 puis de 15 000 en espèces : calcul à la main, comparé à l'interface | Fait à la main le 22 déc. 2026 : reste à payer 0 FCFA, échéance soldée. Même résultat que le logiciel |
| Règle de suspension | Échéance le 17 à 9 h, relance de retard déclarée envoyée le 19 à 10 h : date de suspension calculée à la main avec RM-04 | Fait à la main le 22 déc. 2026 : J+3 = 20 déc. à 9 h ; relance + 24 h = 20 déc. à 10 h ; suspension possible le 20 déc. à 10 h (la plus tardive). Même résultat que la règle codée |
| Sortie sensible | Lecture d'un reçu public et de son PDF : prénom et initiale seulement, aucun numéro de téléphone | Fait le 22 déc. 2026 : page du reçu « Ibrahima F. », pas de numéro ; PDF « Reçu de Ibrahima F. », pas de numéro. Conforme |

---paysage
## Annexe E — Plan de tests détaillé

Les cas T-01 à T-53 ont été exécutés le 6 novembre 2026, et les cas T-54 à T-65 ainsi que la reprise de T-21, T-31 et T-33 le 20 décembre 2026, sauf T-37 à T-40, qui n'ont pas été exécutés. Les preuves sont dans les dossiers `docs/preuves/2026-11-06/` et `docs/preuves/2026-12-20/` du dépôt.

Tableau: Plan de tests détaillé (T-01 à T-65)
{tests}

---portrait
## Annexe F — Guide d'installation et de démarrage

Ce guide permet de lancer Fayeeku de zéro sur un poste macOS, Linux ou Windows (WSL2). La version complète est dans le dépôt (`docs/guide-installation.md`).

Tableau: Prérequis
{prerequis}

Les ports utilisés sur le poste sont les suivants :

- **3010** : interface ;
- **4100** : API ;
- **5434** : PostgreSQL ;
- **6381** : Redis.

Installation en développement :

```
git clone https://github.com/fadilops44/fayeeku.git fayeeku && cd fayeeku
npm install
cp .env.example .env          # puis générer les trois secrets indiqués dans le fichier
docker compose up -d db redis
npx prisma migrate deploy
npm run db:seed               # données de démonstration fictives (efface la base configurée)
npm run dev                   # http://127.0.0.1:3010
```

Tableau: Commandes utiles
{commandes}

---saut
## Annexe G — Scénario de démonstration

Durée visée : 8 à 10 minutes. Chaque étape est reliée à une exigence. **Solution de secours :** captures datées du dossier `docs/preuves/` et vidéo du même scénario, à enregistrer avant la soutenance.

Tableau: Déroulé de la démonstration
{scenario}

Tableau: Questions probables du jury et éléments de réponse
{questions}

---saut
## Annexe H — Configuration du pipeline CI/CD

Fichier `.github/workflows/ci.yml` du dépôt. Les secrets sont lus depuis les secrets GitHub et n'apparaissent pas dans le fichier. Le mot de passe de la base de test, éphémère, est masqué ici.

```
{ci.rstrip()}
```

---saut
## Annexe I — Guide d'entretien proposé pour le recueil des besoins

> Guide préparé pour l'enquête à mener auprès des écoles, centres de formation, salles de sport et associations. Il ne contient aucun résultat. Durée indicative : 20 à 30 minutes. L'accord de la personne est demandé, et aucune donnée personnelle inutile n'est notée.

**1. Présentation de la structure**

- Type de structure, nombre approximatif de membres, élèves ou adhérents.
- Personne chargée des encaissements.

**2. Encaissements actuels**

- Quels paiements sont récurrents (mensuels, trimestriels…) et pour quels montants ?
- Quelle part est payée en espèces, par Wave, par Orange Money ou par un autre moyen ?
- Comment savez-vous qui a payé et qui n'a pas payé ? Avec quel outil (cahier, Excel, application) ?

**3. Retards et relances**

- À quelle fréquence constatez-vous des retards ?
- Comment relancez-vous ? Combien de temps cela prend-il chaque mois ?
- Que se passe-t-il en cas d'impayé prolongé ?

**4. Preuves et reçus**

- Délivrez-vous des reçus ? Sous quelle forme ?
- Avez-vous déjà rencontré des contestations ou de fausses preuves de paiement ?

**5. Attentes**

- Qu'attendriez-vous d'un outil de suivi des paiements ?
- Les rappels WhatsApp automatiques vous paraissent-ils acceptables pour vos membres ?
- Quel prix mensuel vous paraîtrait raisonnable ?

**6. Réaction au prototype (facultatif)**

- Après une courte démonstration : qu'est-ce qui vous paraît utile, inutile ou manquant ?
"""
(R / 'memoire/contenu/60-annexes.md').write_text(md)
print('annexes écrites')
