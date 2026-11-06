import type { PaymentProviderKind } from '@prisma/client';

// Contrat commun à tous les fournisseurs de paiement.
// Ajouter Orange Money réel = écrire une nouvelle implémentation, sans toucher au reste.

export interface CheckoutRequest {
  transactionId: string; // envoyé comme client_reference pour retrouver la transaction
  amount: number;
  currency: 'XOF';
  successUrl: string;
  errorUrl: string;
}

export interface CheckoutSession {
  providerRef: string; // identifiant de session chez le fournisseur
  redirectUrl: string; // page où envoyer le client pour valider le paiement
}

export interface PaymentProvider {
  kind: PaymentProviderKind;
  createCheckout(req: CheckoutRequest): Promise<CheckoutSession>;
}

// Événement normalisé après vérification de la signature
export interface PaymentEvent {
  eventId: string;
  type: string;
  outcome: 'succeeded' | 'failed' | 'ignored';
  providerRef?: string;
  clientReference?: string;
  failureReason?: string;
  raw: unknown;
}

// Format des événements Wave (et du simulateur, qui l'imite)
export function parseWaveEvent(body: any): PaymentEvent {
  const data = body?.data ?? {};
  const base = {
    eventId: String(body?.id ?? ''),
    type: String(body?.type ?? ''),
    providerRef: data.id,
    clientReference: data.client_reference,
    raw: body,
  };
  if (body?.type === 'checkout.session.completed' && data.payment_status === 'succeeded') return { ...base, outcome: 'succeeded' };
  if (body?.type === 'checkout.session.payment_failed') {
    return { ...base, outcome: 'failed', failureReason: data.last_payment_error?.message ?? 'Paiement refusé' };
  }
  return { ...base, outcome: 'ignored' };
}
