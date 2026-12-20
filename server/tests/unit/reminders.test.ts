import { describe, expect, it } from 'vitest';
import { REMINDER_STEPS, dueReminder, shouldSuspend } from '../../src/services/reminders';

const due = new Date('2026-11-10T09:00:00Z');
const at = (hoursFromDue: number) => new Date(due.getTime() + hoursFromDue * 3_600_000);

describe('Règles de relance (EF-07)', () => {
  it('rien avant J-2', () => {
    expect(dueReminder(due, 0, at(-49))).toBeNull();
  });

  it('enchaîne J-2, J-1, J0 puis les trois relances', () => {
    const kinds: string[] = [];
    let step = 0;
    for (const h of [-48, -24, 0, 6, 24, 48]) {
      const r = dueReminder(due, step, at(h));
      expect(r).not.toBeNull();
      kinds.push(r!.kind);
      step = r!.newStep;
    }
    expect(kinds).toEqual(REMINDER_STEPS.map((s) => s.kind));
    expect(dueReminder(due, step, at(200))).toBeNull();
  });

  it('ne renvoie pas deux fois la même étape', () => {
    expect(dueReminder(due, 1, at(-30))).toBeNull(); // J-2 déjà envoyé, J-1 pas encore dû
  });

  it('après une interruption, n’envoie que la dernière étape échue', () => {
    expect(dueReminder(due, 0, at(30))).toEqual({ kind: 'RELANCE_2', newStep: 5 });
  });
});

describe('Règle de suspension (EF-08)', () => {
  it('pas de suspension avant J+3', () => {
    expect(shouldSuspend(due, 6, at(48), at(71))).toBe(false);
  });

  it('pas de suspension tant que toutes les relances ne sont pas préparées', () => {
    expect(shouldSuspend(due, 5, at(24), at(100))).toBe(false);
  });

  it('pas de suspension moins de 24 h après la relance déclarée envoyée', () => {
    // Échéance créée en retard : la relance vient d'être déclarée envoyée
    expect(shouldSuspend(due, 6, at(90), at(100))).toBe(false);
  });

  it('suspension à J+3 quand une relance est déclarée envoyée depuis 24 h', () => {
    expect(shouldSuspend(due, 6, at(48), at(72))).toBe(true);
  });

  it('relances préparées mais jamais déclarées envoyées : pas de suspension (R04)', () => {
    expect(shouldSuspend(due, 6, null, at(24 * 30))).toBe(false);
  });

  it('un envoi déclaré avant l’échéance ne compte pas comme relance de retard', () => {
    expect(shouldSuspend(due, 6, at(-24), at(24 * 30))).toBe(false);
  });
});
