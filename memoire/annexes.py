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

[[À RELIRE, ADAPTER ET SIGNER PAR L'ÉTUDIANT. Retenir uniquement les formulations qui correspondent à la situation réelle.]]

**Projet :** Fayeeku — plateforme SaaS de gestion des encaissements récurrents par mobile money

**Étudiant :** Serigne Fallou SECK [[à vérifier]]

Je déclare avoir utilisé les outils suivants :

- **Google AI Studio (Gemini)**, [[dates exactes]], pour générer le prototype initial de l'interface ;
- **Claude Code (modèle Claude Opus 5.5, Anthropic)**, du 31 octobre au [[date]] 2026, pour l'analyse du prototype, la correction de défauts, l'écriture du serveur, des tests, de la configuration de déploiement, des diagrammes, de la documentation technique et d'une première version de la rédaction de ce mémoire.

Les parties concernées sont [[chapitres, annexes, fichiers — à préciser]].

J'ai effectué les vérifications suivantes : [[relecture du code et du texte, exécution des tests, consultation de la documentation Wave, vérification des sources citées…]].

Les limites constatées sont [[limites et corrections apportées]].

J'assume la responsabilité du contenu remis et je peux expliquer les méthodes, choix et résultats présentés. Les usages ont été réalisés dans le respect des consignes applicables de l'établissement et de l'encadreur.

**Date :** [[date]]

**Nom et signature :** [[à compléter]]

---saut
## Annexe B — Journal synthétique des usages de l'IA

[[À COMPLÉTER : ajouter une ligne pour chaque usage significatif postérieur au 6 novembre 2026, notamment la rédaction assistée du mémoire, et compléter la ligne de Google AI Studio.]]

Tableau: Journal synthétique des usages de l'IA
{journal}
| 16 nov. 2026 — Claude Code | Première version de la rédaction du mémoire à partir de la documentation du projet ; parties à compléter signalées en surligné | [[À COMPLÉTER : relecture, réécriture et vérifications faites par l'étudiant]] |

**Contrôles appliqués aux productions de l'IA :**

- vérification des types, tests automatisés et parcours complet dans un vrai navigateur ;
- faits techniques vérifiés sur la documentation officielle quand elle existe (Wave), ou signalés comme non confirmés (Orange Money) ;
- données uniquement fictives ;
- suppression de toutes les affirmations non démontrées.

Le recueil des besoins n'a **pas** été produit par l'IA.

---saut
## Annexe C — Matrice de traçabilité des exigences

Tableau: Matrice de traçabilité des exigences
{matrice}

---saut
## Annexe D — Suivi des retours de prélecture

[[À REMPLIR après la prélecture du 27 novembre 2026.]]

Tableau: Suivi des retours de prélecture
| Retour reçu (remarque et date) | Correction apportée | Emplacement et statut |
|---|---|---|
| [[ ]] | [[ ]] | [[ ]] |
| [[ ]] | [[ ]] | [[ ]] |
| [[ ]] | [[ ]] | [[ ]] |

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
git clone <adresse-du-dépôt> fayeeku && cd fayeeku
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

Durée visée : 8 à 10 minutes. Chaque étape est reliée à une exigence. **Solution de secours :** captures datées du dossier `docs/preuves/` et vidéo du même scénario [[à enregistrer]].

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

[[Guide PROPOSÉ, à adapter avant usage. Il ne contient aucun résultat : les réponses doivent provenir d'entretiens réellement menés. Durée indicative : 20 à 30 minutes. Demander l'accord de la personne et ne noter aucune donnée personnelle inutile.]]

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
