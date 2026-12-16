/**
 * English for the entries the server itself writes into Conversations: the call log (channel "call": missed calls,
 * voicemails, finished and failed calls), a few system notes in chats, and the delivery errors stored on a message.
 * The database keeps the German text; it is translated when read (stored.ts, storedMessages). `{v0}` … stand for
 * values (a phone number, a name, a duration).
 */
export const MESSAGES_EN: Record<string, string> = {
  // the other party
  'unbekannter Nummer': 'unknown number',
  // call entries: subjects
  'Verpasster Anruf': 'Missed call',
  'Voicemail ({v0})': 'Voicemail ({v0})',
  'Eingehender Anruf ({v0})': 'Incoming call ({v0})',
  'Ausgehender Anruf ({v0})': 'Outgoing call ({v0})',
  'Eingehender Anruf': 'Incoming call',
  'Ausgehender Anruf': 'Outgoing call',
  'Anruf läuft': 'Call in progress',
  Besetzt: 'Busy',
  'Nicht erreicht': 'No answer',
  'Anruf fehlgeschlagen': 'Call failed',
  'Anruf abgebrochen': 'Call canceled',
  // call entries: bodies
  'Verpasster Anruf von {v0}': 'Missed call from {v0}',
  'Verpasster Anruf an {v0}': 'Missed call to {v0}',
  'Verpasster Anruf von {v0} (außerhalb der Geschäftszeiten)': 'Missed call from {v0} (outside business hours)',
  'Verpasster Anruf an {v0} (außerhalb der Geschäftszeiten)': 'Missed call to {v0} (outside business hours)',
  'Voicemail von {v0}': 'Voicemail from {v0}',
  'Voicemail an {v0}': 'Voicemail to {v0}',
  'Anruf von {v0}': 'Call from {v0}',
  'Anruf an {v0}': 'Call to {v0}',
  aufgezeichnet: 'recorded',
  'Verbinde von {v0}': 'Connecting call from {v0}',
  'Verbinde an {v0}': 'Connecting to {v0}',
  'Anruf von {v0}: besetzt': 'Call from {v0}: busy',
  'Anruf an {v0}: besetzt': 'Call to {v0}: busy',
  'Anruf von {v0}: du hast nicht abgenommen': 'Call from {v0}: you did not answer',
  'Anruf an {v0}: du hast nicht abgenommen': 'Call to {v0}: you did not answer',
  'Anruf von {v0}: keine Antwort': 'Call from {v0}: no answer',
  'Anruf an {v0}: keine Antwort': 'Call to {v0}: no answer',
  'Anruf von {v0} fehlgeschlagen': 'Call from {v0} failed',
  'Anruf an {v0} fehlgeschlagen': 'Call to {v0} failed',
  'Anruf von {v0} abgebrochen': 'Call from {v0} canceled',
  'Anruf an {v0} abgebrochen': 'Call to {v0} canceled',
  'Anruf an {v0} – dein Telefon klingelt zuerst': 'Call to {v0}: your phone rings first',
  // system notes in chats
  'Webinar-Frage: {v0}': 'Webinar question: {v0}',
  'Termin gewählt: {v0}': 'Appointment chosen: {v0}',
  // delivery status stored on a message (channel-kit.ts)
  'Verzögert: {v0}': 'Delayed: {v0}',
  'Zustellung verzögert – der Anbieter versucht es weiter': 'Delivery delayed; the provider keeps trying',
  'Unzustellbar (Hard Bounce)': 'Undeliverable (hard bounce)',
  'Nicht zugestellt': 'Not delivered',
  'Als Spam gemeldet': 'Reported as spam',
};
