import type { Frequency, IntervalUnit } from '@prisma/client';

// Calendrier des échéances.
// La n-ième échéance est toujours calculée depuis la date de référence (anchor), jamais depuis
// l'échéance précédente : un abonnement commencé le 31 janvier tombe le 28/29 février puis
// revient au 31 mars, au lieu de glisser au 28 de chaque mois.

export interface Cadence {
  frequency: Frequency;
  intervalUnit?: IntervalUnit | null;
  intervalValue?: number | null;
}

function addMonthsClamped(anchor: Date, months: number): Date {
  const d = new Date(anchor);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

const addDays = (anchor: Date, days: number) => new Date(anchor.getTime() + days * 86_400_000);

// Date de la période n (n = 0 pour la première échéance). null si la fréquence n'a pas de période n.
export function periodDate(anchor: Date, cadence: Cadence, n: number): Date | null {
  switch (cadence.frequency) {
    case 'one_time':
      return n === 0 ? new Date(anchor) : null;
    case 'daily':
      return addDays(anchor, n);
    case 'weekly':
      return addDays(anchor, 7 * n);
    case 'monthly':
      return addMonthsClamped(anchor, n);
    case 'quarterly':
      return addMonthsClamped(anchor, 3 * n);
    case 'yearly':
      return addMonthsClamped(anchor, 12 * n);
    case 'custom': {
      const value = Math.max(1, cadence.intervalValue ?? 1);
      if (cadence.intervalUnit === 'day') return addDays(anchor, value * n);
      if (cadence.intervalUnit === 'week') return addDays(anchor, 7 * value * n);
      return addMonthsClamped(anchor, value * n);
    }
  }
}

// Prochaine échéance après avoir facturé `periodsBilled` périodes, ou null si le plan est terminé
export function nextBillingDate(anchor: Date, cadence: Cadence, periodsBilled: number, endDate?: Date | null): Date | null {
  const next = periodDate(anchor, cadence, periodsBilled);
  if (!next) return null;
  if (endDate && next.getTime() > endDate.getTime()) return null;
  return next;
}
