import { describe, expect, it } from 'vitest';
import { nextBillingDate, periodDate } from '../../src/lib/schedule';

const d = (iso: string) => new Date(`${iso}T09:00:00Z`);
const day = (date: Date | null) => date?.toISOString().slice(0, 10) ?? null;

describe('Calendrier des échéances (EF-03)', () => {
  it('mensuel : un abonnement du 31 janvier tombe en fin de mois puis revient au 31', () => {
    const anchor = d('2026-01-31');
    const dates = [0, 1, 2, 3].map((n) => day(periodDate(anchor, { frequency: 'monthly' }, n)));
    expect(dates).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  });

  it('mensuel : année bissextile', () => {
    expect(day(periodDate(d('2028-01-31'), { frequency: 'monthly' }, 1))).toBe('2028-02-29');
  });

  it('trimestriel et annuel', () => {
    expect(day(periodDate(d('2026-11-30'), { frequency: 'quarterly' }, 1))).toBe('2027-02-28');
    expect(day(periodDate(d('2028-02-29'), { frequency: 'yearly' }, 1))).toBe('2029-02-28');
  });

  it('quotidien, hebdomadaire et personnalisé', () => {
    const a = d('2026-11-06');
    expect(day(periodDate(a, { frequency: 'daily' }, 3))).toBe('2026-11-09');
    expect(day(periodDate(a, { frequency: 'weekly' }, 2))).toBe('2026-11-20');
    expect(day(periodDate(a, { frequency: 'custom', intervalUnit: 'month', intervalValue: 2 }, 1))).toBe('2027-01-06');
    expect(day(periodDate(a, { frequency: 'custom', intervalUnit: 'week', intervalValue: 3 }, 1))).toBe('2026-11-27');
  });

  it('paiement unique : une seule échéance', () => {
    expect(day(periodDate(d('2026-11-06'), { frequency: 'one_time' }, 0))).toBe('2026-11-06');
    expect(periodDate(d('2026-11-06'), { frequency: 'one_time' }, 1)).toBeNull();
  });

  it('date de fin : plus d’échéance au-delà', () => {
    const end = new Date('2027-01-31T23:59:59Z');
    expect(day(nextBillingDate(d('2026-11-06'), { frequency: 'monthly' }, 2, end))).toBe('2027-01-06');
    expect(nextBillingDate(d('2026-11-06'), { frequency: 'monthly' }, 3, end)).toBeNull();
  });
});
