import type { Channel, Merchant } from '@prisma/client';
import { env } from '../config/env';
import { decryptSecret } from '../lib/crypto';
import type { PaymentProvider } from './provider';
import { SimulatorProvider } from './simulator';
import { WaveProvider } from './wave';

// Choix du fournisseur pour un paiement :
//  - Wave réel si le mode est « live » et que le marchand a enregistré sa clé Wave ;
//  - sinon le simulateur (toujours le cas pour Orange Money, dont l'API n'est pas intégrée).
export function resolveProvider(merchant: Pick<Merchant, 'waveApiKeyEnc'>, channel: Channel): PaymentProvider {
  if (env.PAYMENT_MODE === 'live' && channel === 'wave' && merchant.waveApiKeyEnc) {
    return new WaveProvider(decryptSecret(merchant.waveApiKeyEnc, env.APP_ENCRYPTION_KEY), env.WAVE_API_BASE);
  }
  return new SimulatorProvider(env.APP_URL);
}

export const isSimulated = (merchant: Pick<Merchant, 'waveApiKeyEnc'>, channel: Channel) =>
  resolveProvider(merchant, channel).kind === 'simulator';
