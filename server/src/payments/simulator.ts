import { randomToken } from '../lib/crypto';
import type { CheckoutRequest, CheckoutSession, PaymentProvider } from './provider';

// Simulateur de fournisseur, pour la démonstration et les tests sans compte marchand réel.
// Il se comporte comme Wave : une session est créée, le client est redirigé vers une page
// (ici /simulateur/<transaction> dans Fayeeku), puis une notification signée revient au serveur
// par le même chemin HTTP qu'une vraie notification Wave.
export class SimulatorProvider implements PaymentProvider {
  kind = 'simulator' as const;

  constructor(private appUrl: string) {}

  async createCheckout(req: CheckoutRequest): Promise<CheckoutSession> {
    return {
      providerRef: `sim-${randomToken(9)}`,
      redirectUrl: `${this.appUrl}/simulateur/${req.transactionId}`,
    };
  }
}
