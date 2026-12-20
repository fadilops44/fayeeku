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
- **Claude Code (modèle Claude Opus 5.5, Anthropic)**, du 31 octobre au 6 décembre 2026, pour l'analyse du prototype, la correction de défauts, l'écriture du serveur, des tests, de la configuration de déploiement, des diagrammes, de la documentation technique et d'une première version de la rédaction de ce mémoire.

Les parties concernées sont : le code du serveur, des tests et de la configuration de déploiement ; les corrections de l'interface ; la documentation technique du dossier `docs/` et les diagrammes UML ; une première version de tous les chapitres et annexes de ce mémoire, la page de garde, la recherche des sources et des prix (chapitres 1 et 5). Les remerciements, la dédicace et les acquis de la conclusion ont été mis en forme à ma demande, à partir de mes indications (mon encadreur et coach depuis l'Orange Digital Center, ma mère). La mise en forme des sections 2.1 et 2.2 a été faite à partir des informations que j'ai fournies sur le cas du vendeur IPTV ; aucun résultat n'y a été ajouté par l'IA.

J'ai effectué les vérifications suivantes : choix et validation des fonctionnalités proposées ; essais de l'application dans le navigateur ; présentation de l'application au vendeur IPTV ; relecture du mémoire et corrections (par exemple l'ajout des consultants parmi les structures visées) ; vérification des informations sur l'école et sur mon encadreur.

Les limites constatées sont : des contenus inventés et quatre défauts bloquants dans le prototype de Google AI Studio, retirés ou corrigés ; des erreurs de l'agent (apostrophe non échappée, tests mal écrits) détectées par les contrôles automatiques et corrigées ; des sources secondaires contradictoires sur Orange Money, non retenues.

J'assume la responsabilité du contenu remis et je peux expliquer les méthodes, choix et résultats présentés. Les usages ont été réalisés dans le respect des consignes applicables de l'établissement et de l'encadreur.

**Date :** …………………………………

**Nom et signature :** Serigne Fallou SECK …………………………………

---saut
## Annexe B — Journal synthétique des usages de l'IA

Tableau: Journal synthétique des usages de l'IA
{journal}
| 16 nov. 2026 — Claude Code | Première version de la rédaction du mémoire à partir de la documentation du projet ; passages manquants signalés en surligné, tous complétés depuis | Relue par l'étudiant, qui a fourni ses informations (nom, encadreur, école, logo, outils de suivi) et corrigé le résumé |
| 19 nov. 2026 — Claude Code | Intégration de l'origine du projet (cas du vendeur IPTV, raconté par l'étudiant) et des informations sur l'école (site officiel, avis de l'ANAQ-Sup) | Informations fournies ou validées par l'étudiant ; avis ANAQ-Sup lu sur le document original |
| 6 déc. 2026 — Claude Code | Mise en forme des remerciements, de la dédicace, des acquis et des contributions personnelles à partir des indications de l'étudiant | Rédigé à la demande de l'étudiant, qui en assume le contenu |
| 6 déc. 2026 — Claude Code (recherche web) | Page de garde refaite sur le modèle de l'école ; chiffres BCEAO, comparaison des solutions, prix des fournisseurs et seuil de rentabilité ; mise en forme du recueil des besoins à partir des informations de l'étudiant | Chaque chiffre relevé sur la source officielle, avec la date de consultation ; sources inaccessibles (PayDunya) écartées plutôt que supposées ; choix (tarifs, année, absence de planning daté) confirmés par l'étudiant |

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

Cette version est celle envoyée pour la prélecture. Les remarques reçues seront consignées dans le tableau ci-dessous, avec la correction apportée, dans la version finale.

Tableau: Suivi des retours de prélecture
| Retour reçu (remarque et date) | Correction apportée | Emplacement et statut |
|---|---|---|
| Aucun retour reçu à la date d'envoi | — | — |

---paysage
## Annexe E — Plan de tests détaillé

Tous les cas ont été exécutés le 6 novembre 2026, sauf T-37 à T-40, qui n'ont pas été exécutés. Les preuves sont dans le dossier `docs/preuves/2026-11-06/` du dépôt.

Tableau: Plan de tests détaillé (T-01 à T-53)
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
