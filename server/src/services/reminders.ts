// Règles de relance d'une échéance, sans accès à la base : faciles à tester.
//
//   J-2, J-1, J0       rappels avant et le jour de l'échéance
//   RELANCE_1..3       trois nouvelles relances après l'échéance (H+6, J+1, J+2)
//   SUSPENSION         à partir de J+3, et au moins 24 h après la dernière relance, l'échéance
//                      devient impayée et l'inscription est suspendue
//
// Wave et Orange Money exigent une validation du client à chaque paiement : Fayeeku ne débite
// donc jamais de lui-même, il rappelle au bon moment avec le lien de paiement.

const HOUR = 3_600_000;

export const REMINDER_STEPS = [
  { kind: 'J-2', offsetHours: -48 },
  { kind: 'J-1', offsetHours: -24 },
  { kind: 'J0', offsetHours: 0 },
  { kind: 'RELANCE_1', offsetHours: 6 },
  { kind: 'RELANCE_2', offsetHours: 24 },
  { kind: 'RELANCE_3', offsetHours: 48 },
] as const;

export const SUSPEND_AFTER_HOURS = 72;

export type ReminderKind = (typeof REMINDER_STEPS)[number]['kind'];

// Étape de relance à envoyer maintenant, ou null.
// Si le cycle n'a pas tourné depuis longtemps, seule la dernière étape échue est envoyée
// (le membre ne reçoit pas plusieurs messages d'un coup) et les étapes intermédiaires sont sautées.
export function dueReminder(dueAt: Date, reminderStep: number, now: Date): { kind: ReminderKind; newStep: number } | null {
  let found: number | null = null;
  for (let i = reminderStep; i < REMINDER_STEPS.length; i++) {
    if (now.getTime() >= dueAt.getTime() + REMINDER_STEPS[i].offsetHours * HOUR) found = i;
  }
  if (found === null) return null;
  return { kind: REMINDER_STEPS[found].kind, newStep: found + 1 };
}

// Délai minimal entre la dernière relance et la suspension
export const GRACE_AFTER_LAST_REMINDER_HOURS = 24;

// On ne suspend jamais un membre qui n'a pas été prévenu : il faut que la dernière relance soit
// partie et qu'il ait eu au moins 24 h pour payer. Protège le cas où l'échéance a été créée en
// retard (serveur arrêté plusieurs jours) : sans cette règle, il serait suspendu sans aucun rappel.
export function shouldSuspend(dueAt: Date, reminderStep: number, lastReminderAt: Date | null, now: Date): boolean {
  if (now.getTime() < dueAt.getTime() + SUSPEND_AFTER_HOURS * HOUR) return false;
  if (reminderStep < REMINDER_STEPS.length || !lastReminderAt) return false;
  return now.getTime() >= lastReminderAt.getTime() + GRACE_AFTER_LAST_REMINDER_HOURS * HOUR;
}

// Les échéances sont générées assez tôt pour envoyer le rappel J-2
export const GENERATION_HORIZON_HOURS = 48;
