import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { notFound } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { receiptLink } from '../services/messages';

// Reçus publics /recu/<receiptToken>. Le jeton aléatoire (128 bits) fait office de clé, comme pour
// les liens de paiement. Le QR code imprimé sur le PDF renvoie vers la page de vérification :
// un reçu falsifié n'a pas de jeton valide, la page affiche alors « reçu introuvable ».
// Un encaissement annulé garde son reçu, marqué « annulé » avec le motif, pour qu'on ne puisse pas s'en servir.
export const receiptsRouter = Router();

receiptsRouter.use(rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false }));

const CHANNEL_LABEL = { wave: 'Wave', om: 'Orange Money', cash: 'Espèces' } as const;

async function loadReceipt(token: string) {
  const tx = await prisma.transaction.findUnique({
    where: { receiptToken: token },
    include: { merchant: true, invoice: { include: { customer: true, subscription: { include: { plan: true } } } } },
  });
  if (!tx || !['SUCCESS', 'CANCELLED'].includes(tx.status) || !tx.completedAt) throw notFound('Reçu');
  // Reste à payer juste après ce versement (et non aujourd'hui) : le reçu ne change pas dans le temps
  const paidSoFar = await prisma.transaction.aggregate({
    where: { invoiceId: tx.invoiceId, status: 'SUCCESS', completedAt: { lte: tx.completedAt } },
    _sum: { amount: true },
  });
  const inv = tx.invoice;
  return {
    reference: tx.reference,
    amount: tx.amount,
    channel: tx.channel,
    channelLabel: CHANNEL_LABEL[tx.channel],
    simulated: tx.provider === 'simulator',
    paidAt: tx.completedAt,
    merchant: { businessName: tx.merchant.businessName, logo: tx.merchant.logo, phone: tx.merchant.phone, address: tx.merchant.address },
    customerName: inv.customer.name,
    planTitle: inv.subscription.plan.title,
    invoice: { reference: inv.reference, amount: inv.amount, dueAt: inv.dueAt },
    remainingAfter: Math.max(0, inv.amount - (paidSoFar._sum.amount ?? 0)),
    verifyUrl: receiptLink(token),
    cancelled: tx.status === 'CANCELLED' ? { at: tx.cancelledAt, reason: tx.cancelReason } : null,
  };
}

// Prénom et initiale du nom : la page du QR code et le PDF sont accessibles à quiconque a le lien,
// ils n'affichent donc jamais le nom complet (ni le téléphone)
export const publicName = (name: string) => {
  const [first, ...rest] = name.trim().split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1].charAt(0)}.` : first;
};

receiptsRouter.get('/:token', async (req, res) => {
  const r = await loadReceipt(req.params.token);
  res.json({ ...r, customerName: publicName(r.customerName) });
});

// Espaces ordinaires : les polices standard du PDF n'ont pas l'espace fine du format français
const fcfa = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
const date = (d: Date, withTime = false) =>
  d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Africa/Dakar', ...(withTime && { hour: '2-digit', minute: '2-digit' }) });

receiptsRouter.get('/:token/pdf', async (req, res) => {
  const r = await loadReceipt(req.params.token);
  const qr = await QRCode.toBuffer(r.verifyUrl, { margin: 1, width: 240 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="recu-${r.reference}.pdf"`);
  const doc = new PDFDocument({ size: 'A5', margin: 40, info: { Title: `Reçu ${r.reference}`, Author: r.merchant.businessName } });
  doc.pipe(res);

  const left = 40;
  const width = doc.page.width - 80;
  const logo = r.merchant.logo.match(/^data:image\/(png|jpe?g);base64,(.+)$/);
  if (logo) {
    try {
      doc.image(Buffer.from(logo[2], 'base64'), left, 40, { fit: [48, 48] });
    } catch {
      // logo illisible : le reçu reste valable sans lui
    }
  }
  const textLeft = logo ? left + 60 : left;
  doc.font('Helvetica-Bold').fontSize(15).fillColor('#0f172a').text(r.merchant.businessName, textLeft, 42, { width: width - (textLeft - left) });
  doc.font('Helvetica').fontSize(8).fillColor('#64748b').text([r.merchant.address, r.merchant.phone].filter(Boolean).join(' • ') || ' ', textLeft, doc.y + 2);

  doc.moveDown(2).font('Helvetica-Bold').fontSize(11).fillColor('#2563eb').text('REÇU DE PAIEMENT', left, 110);
  doc.font('Helvetica').fontSize(8).fillColor('#64748b').text(`N° ${r.reference} — émis le ${date(r.paidAt, true)}`);

  if (r.cancelled) {
    doc.moveDown(0.6).font('Helvetica-Bold').fontSize(11).fillColor('#e11d48')
      .text(`REÇU ANNULÉ le ${date(r.cancelled.at!, true)} — ce paiement n’est pas valable.`)
      .font('Helvetica').fontSize(8).text(`Motif : ${r.cancelled.reason ?? 'non précisé'}`);
  }
  if (r.simulated) {
    doc.moveDown(0.6).font('Helvetica-Bold').fontSize(8).fillColor('#b45309').text('DÉMONSTRATION — paiement simulé, aucun argent n’a été versé.');
  }

  const rows: [string, string][] = [
    ['Reçu de', publicName(r.customerName)],
    ['Motif', r.planTitle],
    ['Échéance', `${r.invoice.reference} du ${date(r.invoice.dueAt)}`],
    ['Mode de paiement', r.channelLabel],
    ['Montant de l’échéance', fcfa(r.invoice.amount)],
    ['Reste à payer', r.remainingAfter ? fcfa(r.remainingAfter) : 'Échéance soldée'],
  ];
  let y = doc.y + 18;
  for (const [label, value] of rows) {
    doc.font('Helvetica').fontSize(9).fillColor('#64748b').text(label, left, y);
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a').text(value, left + 120, y, { width: width - 120 });
    y = Math.max(doc.y, y + 12) + 8;
  }

  y += 6;
  doc.roundedRect(left, y, width, 46, 8).fill('#f1f5f9');
  doc.font('Helvetica').fontSize(9).fillColor('#64748b').text(r.cancelled ? 'Montant annulé' : 'Montant reçu', left + 14, y + 10);
  doc.font('Helvetica-Bold').fontSize(18).fillColor(r.cancelled ? '#94a3b8' : '#059669').text(fcfa(r.amount), left + 14, y + 22);

  const qrSize = 92;
  const qrY = y + 66;
  doc.image(qr, left, qrY, { width: qrSize });
  doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a').text('Vérifier ce reçu', left + qrSize + 14, qrY + 14);
  doc.font('Helvetica').fontSize(8).fillColor('#64748b')
    .text('Scannez le code : la page officielle confirme le paiement s’il est authentique.', left + qrSize + 14, doc.y + 4, { width: width - qrSize - 14 })
    .text(r.verifyUrl, { width: width - qrSize - 14 });

  doc.font('Helvetica').fontSize(7).fillColor('#94a3b8').text(
    `Reçu émis par Fayeeku pour le compte de ${r.merchant.businessName}. Les fonds sont versés directement au marchand.`,
    left,
    doc.page.height - 60,
    { width, align: 'center' },
  );
  doc.end();
});
