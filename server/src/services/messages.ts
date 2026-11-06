import type { Prisma } from '@prisma/client';
import { env } from '../config/env';

// Messages WhatsApp destinés aux membres.
// Sans compte WhatsApp Business API, Fayeeku prépare le message et un lien wa.me ;
// le marchand l'ouvre d'un clic et l'envoie depuis son propre WhatsApp.

// Numéro au format international sans « + » (ex. 221771234567), comme l'exige wa.me
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '').replace(/^00/, '');
  if (digits.length === 9 && /^[37]/.test(digits)) return `221${digits}`; // numéro sénégalais local
  return digits;
}

export const waLink = (phone: string, text: string) => `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(text)}`;

export const payLink = (payToken: string) => `${env.APP_URL}/pay/${payToken}`;

const fcfa = (n: number) => `${n.toLocaleString('fr-FR').replace(/ /g, ' ')} FCFA`;
const day = (d: Date) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' });

export interface MessageContext {
  firstName: string;
  businessName: string;
  planTitle: string;
  amount: number;
  dueAt: Date;
  payToken: string;
}

export function buildMessage(kind: string, c: MessageContext): string {
  const link = payLink(c.payToken);
  const hello = `Bonjour ${c.firstName} 👋`;
  switch (kind) {
    case 'J-2':
    case 'J-1':
      return `${hello}\nPetit rappel de ${c.businessName} : votre paiement « ${c.planTitle} » de ${fcfa(c.amount)} arrive à échéance le ${day(c.dueAt)}.\nPayer par Wave ou Orange Money : ${link}`;
    case 'J0':
      return `${hello}\nVotre paiement « ${c.planTitle} » de ${fcfa(c.amount)} pour ${c.businessName} est dû aujourd'hui.\nPayer en 1 minute : ${link}`;
    case 'RELANCE_1':
    case 'RELANCE_2':
    case 'RELANCE_3':
      return `${hello}\nSauf erreur, votre paiement « ${c.planTitle} » de ${fcfa(c.amount)} (échéance du ${day(c.dueAt)}) n'est pas encore reçu par ${c.businessName}.\nVous pouvez régler ici : ${link}`;
    case 'SUSPENSION':
      return `${hello}\nFaute de paiement, votre inscription « ${c.planTitle} » chez ${c.businessName} est suspendue. Elle sera réactivée dès le règlement de ${fcfa(c.amount)} : ${link}`;
    case 'RECU':
      return `${hello}\n${c.businessName} confirme la réception de votre paiement de ${fcfa(c.amount)} (« ${c.planTitle} »). Merci 🙏`;
    case 'BIENVENUE':
      return `${hello}\n${c.businessName} vous a inscrit à « ${c.planTitle} » (${fcfa(c.amount)}). Vos paiements se feront par Wave ou Orange Money via ce lien personnel : ${link}`;
    default:
      return `${hello}\nVotre paiement « ${c.planTitle} » de ${fcfa(c.amount)} pour ${c.businessName} : ${link}`;
  }
}

// Contexte d'un message à partir d'une échéance chargée avec ses relations
export type InvoiceWithContext = Prisma.InvoiceGetPayload<{
  include: { customer: true; merchant: true; subscription: { include: { plan: true } } };
}>;

export const contextFromInvoice = (inv: InvoiceWithContext): MessageContext => ({
  firstName: inv.customer.name.split(' ')[0],
  businessName: inv.merchant.businessName,
  planTitle: inv.subscription.plan.title,
  amount: inv.amount,
  dueAt: inv.dueAt,
  payToken: inv.subscription.payToken,
});

export const invoiceContextInclude = {
  customer: true,
  merchant: true,
  subscription: { include: { plan: true } },
} as const;
