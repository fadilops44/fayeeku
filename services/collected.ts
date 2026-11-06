import { Transaction } from '../types';

// L'argent encaissé = chaque versement réussi, à sa date (et non l'échéance une fois soldée) :
// un versement partiel ou un paiement en espèces compte dès qu'il est reçu ; un encaissement annulé ne compte pas.
export const collectedPayments = (transactions: Transaction[]) =>
  transactions.flatMap(t => t.receipts.filter(r => !r.cancelled).map(r => ({ amount: r.amount, paidAt: r.paidAt, channel: r.channel, customerId: t.customerId })));
