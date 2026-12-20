// Règles de relance d'une échéance, sans accès à la base : faciles à tester.
//
//   J-2, J-1, J0       rappels avant et le jour de l'échéance
//   RELANCE_1..3       trois nouvelles relances après l'échéance (H+6, J+1, J+2)
//   SUSPENSION         à partir de J+3, toutes les relances préparées, et au moins 24 h après une
//                      relance dont le marchand a déclaré l'envoi : l'échéance devient impayée et
//                      l'inscription est suspendue
//
// Fayeeku prépare les messages mais ne les envoie pas : c'est le marchand qui les envoie depuis
// WhatsApp. Un message passe donc par trois états : préparé (TO_SEND), ouvert dans WhatsApp
// (OPENED), envoi déclaré par le marchand (SENT). La réception par le membre n'est pas vérifiable.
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

// On ne suspend jamais un membre sans qu'une relance après l'échéance ait été déclarée envoyée
// par le marchand, et sans lui laisser ensuite au moins 24 h pour payer.
// - relance préparée mais jamais envoyée, ou WhatsApp ouvert sans confirmation : pas de suspension ;
// - cycle arrêté plusieurs jours : les relances sont préparées à la reprise, la suspension attend
//   toujours une relance déclarée envoyée depuis 24 h.
// La garantie porte sur l'envoi déclaré, pas sur la lecture du message, qui n'est pas vérifiable.
export function shouldSuspend(dueAt: Date, reminderStep: number, lastReminderSentAt: Date | null, now: Date): boolean {
  if (now.getTime() < dueAt.getTime() + SUSPEND_AFTER_HOURS * HOUR) return false;
  if (reminderStep < REMINDER_STEPS.length) return false;
  if (!lastReminderSentAt || lastReminderSentAt.getTime() < dueAt.getTime()) return false;
  return now.getTime() >= lastReminderSentAt.getTime() + GRACE_AFTER_LAST_REMINDER_HOURS * HOUR;
}

// Messages dont l'envoi déclaré compte comme « membre prévenu » d'un retard
export const LATE_REMINDER_KINDS = ['RELANCE_1', 'RELANCE_2', 'RELANCE_3', 'MANUEL'];

// Les échéances sont générées assez tôt pour envoyer le rappel J-2
export const GENERATION_HORIZON_HOURS = 48;
