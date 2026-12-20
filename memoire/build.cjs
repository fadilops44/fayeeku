// Construit le mémoire Word à partir des fichiers texte de memoire/contenu/.
// Usage : node memoire/build.cjs [fichier-de-sortie.docx]
//
// Syntaxe des fichiers de contenu (Markdown simplifié) :
//   #, ##, ###, ####      titres de niveau 1 à 4 (sommaire et table des matières générés par Word)
//   texte                 paragraphe ; **gras**, *italique*, `code`, [[À COMPLÉTER : …]] surligné en jaune
//   - élément             liste à puces ; « 1. élément » liste numérotée (le numéro est écrit tel quel)
//   Tableau: titre        titre du tableau suivant (numéroté automatiquement), puis un tableau | a | b |
//   ![titre](chemin.png)  figure numérotée, chemin relatif à la racine du projet
//   > texte               encadré (remarque)
//   ```                   bloc de code
//   #! Titre              titre d'une page liminaire (remerciements, résumé…), hors sommaire
//   ---saut               saut de page ; ---paysage / ---portrait : change l'orientation des pages suivantes

const fs = require('fs');
const path = require('path');
const {
  AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, ImageRun, LevelFormat, Packer, PageBreak,
  PageNumber, PageOrientation, Paragraph, SequentialIdentifier, ShadingType, Table, TableCell, TableOfContents,
  TableRow, TableBorders, TabStopType, TextRun, VerticalAlign, WidthType, NumberFormat, HighlightColor, SectionType,
  PageBorderDisplay, PageBorderOffsetFrom, PageBorderZOrder, UnderlineType, TextWrappingType,
  HorizontalPositionRelativeFrom, HorizontalPositionAlign, VerticalPositionRelativeFrom,
} = require('docx');

const ROOT = path.resolve(__dirname, '..');
const CONTENT = path.join(__dirname, 'contenu');
const OUT = process.argv[2] || path.join(__dirname, 'Memoire_Fayeeku.docx');

const FONT = 'Times New Roman';
const HEAD_FONT = 'Arial';
const MARGIN = 1417; // 2,5 cm
const A4 = { width: 11906, height: 16838 };
const CONTENT_W = A4.width - 2 * MARGIN; // largeur utile en portrait (DXA)
const CONTENT_W_LAND = A4.height - 2 * MARGIN;
const ACCENT = '1F3864';

// ---------- Texte enrichi ----------

function runs(text, base = {}) {
  const out = [];
  const re = /(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith('[[')) out.push(new TextRun({ text: `[${t.slice(2, -2)}]`, ...base, bold: true, highlight: HighlightColor.YELLOW }));
    else if (t.startsWith('**')) out.push(new TextRun({ text: t.slice(2, -2), ...base, bold: true }));
    else if (t.startsWith('`')) out.push(new TextRun({ text: t.slice(1, -1), ...base, font: 'Consolas', size: (base.size ?? 24) - 3 }));
    else out.push(new TextRun({ text: t.slice(1, -1), ...base, italics: true }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}

const para = (text, opts = {}) => new Paragraph({ children: runs(text, opts.run), ...opts.p });

// ---------- Légendes numérotées (listes des tableaux et des figures) ----------

function caption(label, title) {
  return new Paragraph({
    style: 'Caption',
    keepNext: label === 'Tableau',
    alignment: AlignmentType.CENTER,
    children: [new TextRun(`${label} `), new SequentialIdentifier(label), new TextRun(` : ${title}`)],
  });
}

// ---------- Figures ----------

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

function figure(rel, title, landscape) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) throw new Error(`Figure introuvable : ${rel}`);
  const { w, h } = pngSize(file);
  const maxW = landscape ? 920 : 600; // pixels à 96 ppp
  const maxH = landscape ? 560 : 860;
  const k = Math.min(maxW / w, maxH / h, 1);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 120, after: 60 },
      children: [new ImageRun({ type: 'png', data: fs.readFileSync(file), transformation: { width: Math.round(w * k), height: Math.round(h * k) } })],
    }),
    caption('Figure', title),
  ];
}

// ---------- Tableaux ----------

// En-têtes de tableaux au bordeaux de la charte de l'école (même couleur que le cadre de la page de garde)
const ROUGE_TABLEAU = 'A82D55';
const border = { style: BorderStyle.SINGLE, size: 4, color: '9AA5B1' };
const borders = { top: border, bottom: border, left: border, right: border };

function table(rows, landscape) {
  const width = landscape ? CONTENT_W_LAND : CONTENT_W;
  const n = rows[0].length;
  // Largeur des colonnes proportionnelle à la longueur moyenne du texte, bornée
  // Poids d'une colonne : longueur moyenne du texte, mais jamais moins que son mot le plus long
  const weights = [...Array(n)].map((_, c) => {
    const cells = rows.map((r) => (r[c] ?? '').replace(/[*`\[\]]/g, ''));
    const avg = cells.reduce((a, t) => a + Math.min(t.length, 160), 0) / cells.length;
    const word = Math.max(...cells.map((t) => Math.max(0, ...t.split(/\s+/).map((w) => Math.min(w.length, 18)))));
    return Math.max(Math.sqrt(avg), word / 2.4, 2.2);
  });
  const sum = weights.reduce((a, b) => a + b, 0);
  const cols = weights.map((x) => Math.floor((x / sum) * width));
  cols[n - 1] += width - cols.reduce((a, b) => a + b, 0);
  const size = n >= 6 ? 17 : n >= 4 ? 19 : 20;
  return new Table({
    width: { size: width, type: WidthType.DXA },
    columnWidths: cols,
    rows: rows.map((r, i) => new TableRow({
      tableHeader: i === 0,
      cantSplit: true,
      children: cols.map((w, c) => new TableCell({
        width: { size: w, type: WidthType.DXA },
        borders,
        verticalAlign: VerticalAlign.CENTER,
        shading: i === 0 ? { fill: ROUGE_TABLEAU, type: ShadingType.CLEAR, color: 'auto' } : undefined,
        margins: { top: 50, bottom: 50, left: 80, right: 80 },
        children: [new Paragraph({
          spacing: { before: 0, after: 0, line: 240 },
          children: runs(r[c] ?? '', { size, bold: i === 0 || undefined, color: i === 0 ? 'FFFFFF' : undefined, font: FONT }),
        })],
      })),
    })),
  });
}

// ---------- Lecture du contenu ----------

function parse(src, state) {
  const out = [];
  const lines = src.replace(/\r/g, '').split('\n');
  let pendingTableTitle = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;

    if (line.startsWith('---')) {
      const kind = line.slice(3).trim();
      if (kind === 'saut') out.push(new Paragraph({ children: [new PageBreak()] }));
      else {
        out.push({ orientation: kind }); // traité par l'assemblage des sections
        // Les tableaux et figures qui suivent prennent la largeur de la nouvelle orientation
        state.layout = kind === 'paysage';
      }
      continue;
    }
    if (line.startsWith('#! ')) {
      // Titre de page liminaire : centré, hors sommaire
      out.push(new Paragraph({ style: 'TitreLiminaire', pageBreakBefore: true, children: [new TextRun(line.slice(3))] }));
      continue;
    }
    const h = line.match(/^(#{1,4}) (.*)$/);
    if (h) {
      const level = h[1].length;
      out.push(new Paragraph({
        heading: [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4][level - 1],
        pageBreakBefore: level === 1 || (level === 2 && h[2].startsWith('Chapitre')),
        children: runs(h[2]),
      }));
      continue;
    }
    if (line.startsWith('Tableau:')) { pendingTableTitle = line.slice(8).trim(); continue; }
    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        if (!cells.every((c) => /^:?-{3,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      i--;
      if (pendingTableTitle) out.push(caption('Tableau', pendingTableTitle));
      pendingTableTitle = null;
      out.push(table(rows, state.layout ?? state.landscape));
      out.push(new Paragraph({ spacing: { before: 0, after: 120 }, children: [] }));
      continue;
    }
    const img = line.match(/^!\[(.*)\]\((.*)\)$/);
    if (img) { out.push(...figure(img[2], img[1], state.layout ?? state.landscape)); continue; }
    if (line.startsWith('```')) {
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        out.push(new Paragraph({
          shading: { fill: 'F2F4F7', type: ShadingType.CLEAR, color: 'auto' },
          spacing: { before: 0, after: 0, line: 240 },
          indent: { left: 200 },
          children: [new TextRun({ text: lines[i] || ' ', font: 'Consolas', size: 17 })],
        }));
        i++;
      }
      out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
      continue;
    }
    if (line.startsWith('> ')) {
      out.push(new Paragraph({
        border: { left: { style: BorderStyle.SINGLE, size: 18, color: ACCENT, space: 8 } },
        shading: { fill: 'EEF2F7', type: ShadingType.CLEAR, color: 'auto' },
        indent: { left: 240, right: 120 },
        spacing: { before: 120, after: 120, line: 300 },
        children: runs(line.slice(2), { size: 22 }),
      }));
      continue;
    }
    const bullet = line.match(/^(\s*)- (.*)$/);
    if (bullet) {
      out.push(new Paragraph({ numbering: { reference: 'puces', level: bullet[1].length >= 2 ? 1 : 0 }, spacing: { after: 60 }, children: runs(bullet[2]) }));
      continue;
    }
    const num = line.match(/^(\d+)\. (.*)$/);
    if (num) {
      out.push(new Paragraph({
        indent: { left: 567, hanging: 340 },
        spacing: { after: 60 },
        tabStops: [{ type: TabStopType.LEFT, position: 567 }],
        children: [new TextRun(`${num[1]}.\t`), ...runs(num[2])],
      }));
      continue;
    }
    out.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, children: runs(line) }));
  }
  return out;
}

// ---------- En-têtes et pieds de page ----------

const footer = () => ({
  default: new Footer({
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 20 })] })],
  }),
});
const header = () => ({
  default: new Header({
    children: [new Paragraph({
      alignment: AlignmentType.RIGHT,
      border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: '9AA5B1', space: 4 } },
      children: [new TextRun({ text: 'Fayeeku — Mémoire de Licence professionnelle Génie logiciel', size: 17, color: '5A6573', italics: true })],
    })],
  }),
});

// ---------- Assemblage ----------

const read = (f) => fs.readFileSync(path.join(CONTENT, f), 'utf8');
const files = fs.readdirSync(CONTENT).filter((f) => f.endsWith('.md')).sort();

function pageSize(landscape) {
  return { width: A4.width, height: A4.height, orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT };
}

const sections = [];

// 1. Page de garde (sans numéro), sur le modèle fourni par l'école :
//    cadre de page bordeaux, drapeau, ministère, écusson, thème dans un parchemin.
const garde = JSON.parse(fs.readFileSync(path.join(__dirname, 'garde.json'), 'utf8'));
const BORDEAUX = garde.couleur || 'A82D55';
const G = 'Times New Roman';
function imagePara(rel, width, spacing = { before: 60, after: 60 }) {
  const file = path.join(ROOT, rel);
  const { w, h } = pngSize(file);
  return new Paragraph({
    alignment: AlignmentType.CENTER, spacing,
    children: [new ImageRun({ type: 'png', data: fs.readFileSync(file), transformation: { width, height: Math.round((width * h) / w) } })],
  });
}
const center = (text, size, extra = {}, spacing = { before: 0, after: 80 }) => new Paragraph({
  alignment: AlignmentType.CENTER, spacing: { line: 260, ...spacing }, children: runs(text, { size, font: G, ...extra }),
});
// Parchemin : image flottante derrière le texte du thème
const cadreFile = path.join(ROOT, garde.cadre);
const cadreDim = pngSize(cadreFile);
const CADRE_W = 600;
const cadreH = Math.round((CADRE_W * cadreDim.h) / cadreDim.w);
const EMU = 9525; // 1 px = 9525 EMU
const parchemin = new ImageRun({
  type: 'png', data: fs.readFileSync(cadreFile),
  transformation: { width: CADRE_W, height: cadreH },
  floating: {
    horizontalPosition: { relative: HorizontalPositionRelativeFrom.MARGIN, align: HorizontalPositionAlign.CENTER },
    verticalPosition: { relative: VerticalPositionRelativeFrom.PARAGRAPH, offset: -44 * EMU },
    behindDocument: true, allowOverlap: true, lockAnchor: true,
    wrap: { type: TextWrappingType.NONE },
  },
});
const dansCadre = { left: 1100, right: 1100 };
const ligneGarde = (l, j, k) => new Paragraph({
  alignment: AlignmentType.LEFT, spacing: { after: 60 },
  indent: k === 0 ? { left: 200 } : { left: 900 },
  children: j === 0
    ? [new TextRun({ text: l, font: G, size: 24, bold: true, underline: { type: UnderlineType.SINGLE } })]
    : runs(l, { font: G, size: j === 1 ? 24 : 20, bold: j === 1 || undefined, italics: j > 1 || undefined }),
});
sections.push({
  properties: {
    page: {
      size: pageSize(false),
      margin: { top: 1134, bottom: 1134, left: MARGIN, right: MARGIN },
      borders: {
        pageBorders: { display: PageBorderDisplay.ALL_PAGES, offsetFrom: PageBorderOffsetFrom.PAGE, zOrder: PageBorderZOrder.FRONT },
        pageBorderTop: { style: BorderStyle.DOUBLE, size: 6, color: BORDEAUX, space: 24 },
        pageBorderBottom: { style: BorderStyle.DOUBLE, size: 6, color: BORDEAUX, space: 24 },
        pageBorderLeft: { style: BorderStyle.DOUBLE, size: 6, color: BORDEAUX, space: 24 },
        pageBorderRight: { style: BorderStyle.DOUBLE, size: 6, color: BORDEAUX, space: 24 },
      },
    },
  },
  children: [
    center(garde.republique, 24, { bold: true }, { before: 120, after: 80 }),
    imagePara(garde.drapeau, 110, { before: 40, after: 60 }),
    center(garde.devise, 22, { bold: true, italics: true }, { before: 0, after: 160 }),
    ...garde.ministere.map((l, i) => center(l, 22, { bold: true }, { before: 0, after: i === garde.ministere.length - 1 ? 160 : 0 })),
    center(garde.ecole, 24, { bold: true }),
    imagePara(garde.logoImage, 120, { before: 60, after: 120 }),
    center(garde.diplome, 26, { bold: true }, { before: 0, after: 20 }),
    center(garde.specialite, 24, { bold: true }, { before: 0, after: 300 }),
    new Paragraph({
      alignment: AlignmentType.CENTER, indent: dansCadre, spacing: { before: 120, after: 100 },
      children: [parchemin, new TextRun({ text: 'Thème :', font: G, size: 26, bold: true, underline: { type: UnderlineType.SINGLE } })],
    }),
    new Paragraph({ alignment: AlignmentType.CENTER, indent: dansCadre, spacing: { after: 80, line: 300 }, children: runs(garde.titre, { font: G, size: 28, bold: true }) }),
    new Paragraph({ alignment: AlignmentType.CENTER, indent: dansCadre, spacing: { after: 0, line: 276 }, children: runs(garde.soustitre, { font: G, size: 24, italics: true }) }),
    new Paragraph({ spacing: { before: 0, after: 0 }, children: [] }),
    new Paragraph({ spacing: { before: 760, after: 0 }, children: [] }),
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      columnWidths: [CONTENT_W / 2, CONTENT_W / 2],
      borders: TableBorders.NONE,
      rows: [new TableRow({
        children: [garde.gauche, garde.droite].map((lines, k) => new TableCell({
          width: { size: CONTENT_W / 2, type: WidthType.DXA },
          borders: TableBorders.NONE,
          children: lines.map((l, j) => ligneGarde(l, j, k)),
        })),
      })],
    }),
    new Paragraph({ spacing: { before: 700 }, children: [] }),
    center(garde.annee, 26, { bold: true }),
  ],
});

// 2. Pages liminaires (numérotation romaine) : remerciements, dédicace, préambule, listes, sigles, résumés, sommaire
const lim = [];
const titreLim = (t) => new Paragraph({ style: 'TitreLiminaire', pageBreakBefore: lim.length > 0, children: [new TextRun(t)] });
const state = { landscape: false };

lim.push(...parse(read('00-liminaires.md'), state).filter((x) => !(x && x.orientation)));
lim.push(titreLim('Liste des tableaux'));
lim.push(new TableOfContents('Liste des tableaux', { hyperlink: true, captionLabelIncludingNumbers: 'Tableau' }));
lim.push(titreLim('Liste des figures'));
lim.push(new TableOfContents('Liste des figures', { hyperlink: true, captionLabelIncludingNumbers: 'Figure' }));
lim.push(...parse(read('01-sigles-resumes.md'), state).filter((x) => !(x && x.orientation)));
lim.push(titreLim('Sommaire'));
lim.push(new TableOfContents('Sommaire', { hyperlink: true, headingStyleRange: '1-2' }));

sections.push({
  properties: {
    type: SectionType.NEXT_PAGE,
    page: { size: pageSize(false), margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN }, pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN } },
  },
  footers: footer(),
  children: lim,
});

// 3. Corps et annexes : une section par changement d'orientation
let current = [];
let first = true;
const flush = () => {
  if (!current.length) return;
  sections.push({
    properties: {
      type: SectionType.NEXT_PAGE,
      page: {
        size: pageSize(state.landscape),
        margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
        ...(first && { pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } }),
      },
    },
    headers: header(),
    footers: footer(),
    children: current,
  });
  first = false;
  current = [];
};

for (const f of files.filter((f) => !f.startsWith('00') && !f.startsWith('01'))) {
  if (f.includes('table-des-matieres')) {
    current.push(new Paragraph({ style: 'TitreLiminaire', pageBreakBefore: true, children: [new TextRun('Table des matières')] }));
    current.push(new TableOfContents('Table des matières', { hyperlink: true, headingStyleRange: '1-4' }));
    continue;
  }
  for (const el of parse(read(f), state)) {
    if (el && el.orientation) {
      flush();
      state.landscape = el.orientation === 'paysage';
      continue;
    }
    current.push(el);
  }
}
flush();

const doc = new Document({
  creator: garde.auteur,
  title: 'Fayeeku — Mémoire de Licence professionnelle',
  ...(!process.env.SANS_MAJ_CHAMPS && { features: { updateFields: true } }),
  styles: {
    default: { document: { run: { font: FONT, size: 24 }, paragraph: { spacing: { line: 336, after: 120 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: HEAD_FONT, size: 34, bold: true, color: ACCENT }, paragraph: { spacing: { before: 240, after: 240 }, keepNext: true, keepLines: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: HEAD_FONT, size: 29, bold: true, color: ACCENT }, paragraph: { spacing: { before: 360, after: 180 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: HEAD_FONT, size: 25, bold: true, color: '2F4A70' }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, keepLines: true, outlineLevel: 2 } },
      { id: 'Heading4', name: 'Heading 4', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: HEAD_FONT, size: 23, bold: true, italics: true, color: '2F4A70' }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, keepLines: true, outlineLevel: 3 } },
      { id: 'Caption', name: 'caption', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 20, italics: true, color: '333F4F' }, paragraph: { spacing: { before: 60, after: 200 } } },
      { id: 'TitreLiminaire', name: 'Titre liminaire', basedOn: 'Normal', next: 'Normal', run: { font: HEAD_FONT, size: 32, bold: true, color: ACCENT }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 240, after: 360 } } },
    ],
  },
  numbering: {
    config: [{
      reference: 'puces',
      levels: [
        { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 283 } } } },
        { level: 1, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1134, hanging: 283 } } } },
      ],
    }],
  },
  sections,
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT, buf);
  console.log(`Mémoire écrit : ${OUT}`);
});
