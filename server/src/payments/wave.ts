import { HttpError } from '../lib/errors';
import type { CheckoutRequest, CheckoutSession, PaymentProvider } from './provider';

// Wave Checkout API — https://docs.wave.com/checkout
// POST /v1/checkout/sessions crée une session valable 30 minutes ; le client ouvre wave_launch_url
// dans son navigateur, qui bascule vers l'application Wave pour valider le paiement.
export class WaveProvider implements PaymentProvider {
  kind = 'wave' as const;

  constructor(
    private apiKey: string,
    private baseUrl: string,
  ) {}

  async createCheckout(req: CheckoutRequest): Promise<CheckoutSession> {
    const res = await fetch(`${this.baseUrl}/v1/checkout/sessions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: String(req.amount),
        currency: req.currency,
        success_url: req.successUrl,
        error_url: req.errorUrl,
        client_reference: req.transactionId,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const body: any = await res.json().catch(() => ({}));
    if (!res.ok || !body.wave_launch_url) {
      console.error('[wave] création de session refusée', res.status, body?.code ?? body);
      throw new HttpError(502, 'Wave est indisponible pour le moment. Réessayez dans quelques minutes.', 'provider_error');
    }
    return { providerRef: body.id, redirectUrl: body.wave_launch_url };
  }
}
