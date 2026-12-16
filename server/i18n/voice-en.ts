/**
 * English for the AI phone agent (services/voice-ai.ts, modules/voice-ai.ts, voice-phone.ts, voice-outbound.ts):
 * the fixed lines callers hear, the default greeting and goodbye, and the call outcomes the team reads.
 * Keyed by the German text; `{v0}` stands for a value (a date, a business name, a link).
 */
export const VOICE_EN: Record<string, string> = {
  // defaults
  'Guten Tag, Sie sprechen mit dem digitalen Assistenten von {{location.name}}. Wie kann ich Ihnen helfen?': 'Hello, you have reached the digital assistant of {{location.name}}. How can I help you?',
  'Vielen Dank für Ihren Anruf. Auf Wiederhören!': 'Thank you for calling. Goodbye!',
  'Hallo {{contact.first_name}}, hier spricht der KI-Assistent von {{location.name}}. Sie hatten sich bei uns gemeldet – haben Sie zwei Minuten?': 'Hi {{contact.first_name}}, this is the AI assistant from {{location.name}}. You recently reached out to us. Do you have two minutes?',
  'Hallo {{contact.first_name}}, hier spricht der KI-Assistent von {{location.name}}. Ich würde gern einen Termin mit Ihnen vereinbaren – passt es gerade kurz?': 'Hi {{contact.first_name}}, this is the AI assistant from {{location.name}}. I would like to set up an appointment with you. Is now a good time?',
  'Hallo {{contact.first_name}}, hier spricht der KI-Assistent von {{location.name}}. Ich rufe wegen Ihres Termins an – haben Sie kurz Zeit?': 'Hi {{contact.first_name}}, this is the AI assistant from {{location.name}}. I am calling about your appointment. Do you have a moment?',
  // fixed lines during the call
  'Einen Moment bitte.': 'One moment, please.',
  'Ich bin gleich so weit.': 'Almost there.',
  'Entschuldigung, ich habe gerade eine technische Störung.': 'Sorry, I am having a technical problem right now.',
  'Bitte hinterlassen Sie nach dem Signalton Ihren Namen, Ihre Nummer und Ihr Anliegen – wir rufen zurück.': 'Please leave your name, number and the reason for your call after the tone, and we will call you back.',
  'Bitte rufen Sie später noch einmal an.': 'Please call again later.',
  'Ich habe Ihren Termin eingetragen: {v0}. Kann ich sonst noch etwas für Sie tun?': 'I have booked your appointment for {v0}. Is there anything else I can do for you?',
  'Ich habe Ihren Termin eingetragen: {v0}. Sie bekommen gleich eine SMS mit den Details. Kann ich sonst noch etwas für Sie tun?': 'I have booked your appointment for {v0}. You will get a text message with the details shortly. Is there anything else I can do for you?',
  'Leider kann ich Ihnen gerade keine SMS schicken. Möchten Sie den Termin direkt mit mir ausmachen?': 'Unfortunately I cannot send you a text right now. Would you like to book the appointment with me directly?',
  'Die SMS ließ sich leider gerade nicht senden. Möchten Sie den Termin direkt mit mir ausmachen?': 'The text message could not be sent just now. Would you like to book the appointment with me directly?',
  'Leider kann ich gerade niemanden erreichen. Ich nehme Ihr Anliegen aber gern als Nachricht auf – worum geht es?': 'Unfortunately I cannot reach anyone right now, but I am happy to take a message. What is it about?',
  'Ich verbinde Sie, einen Moment bitte.': 'I will put you through, one moment please.',
  'Entschuldigung, das habe ich nicht ganz verstanden. Können Sie es bitte noch einmal anders sagen?': 'Sorry, I did not quite catch that. Could you say it another way?',
  'Wie kann ich Ihnen sonst helfen?': 'How else can I help you?',
  'Das hat leider nicht geklappt. Soll ich es anders versuchen, oder nehme ich Ihr Anliegen als Nachricht für das Team auf?': 'Unfortunately that did not work. Should I try another way, or shall I take a message for the team?',
  'Ich höre Sie leider nicht. Rufen Sie gern noch einmal an. Auf Wiederhören!': 'I cannot hear you, unfortunately. Please feel free to call again. Goodbye!',
  'Sind Sie noch da? Wie kann ich Ihnen helfen?': 'Are you still there? How can I help you?',
  'Vielen Dank, ich habe alles notiert. Unser Team meldet sich bei Ihnen. Auf Wiederhören!': 'Thank you, I have noted everything. Our team will get back to you. Goodbye!',
  'Entschuldigung, da ist etwas schiefgegangen. Können Sie das bitte noch einmal sagen?': 'Sorry, something went wrong. Could you please say that again?',
  'Entschuldigung, ich habe Sie gerade nicht verstanden. Können Sie das bitte noch einmal sagen?': 'Sorry, I did not understand you just now. Could you please say that again?',
  'Leider ist gerade niemand erreichbar. Ich nehme Ihr Anliegen aber gern als Nachricht für das Team auf. Worum geht es?': 'Unfortunately no one is available right now, but I am happy to take a message for the team. What is it about?',
  // text messages to the caller
  'Ihr Termin bei {v0}: {v1} ({v2}). Verwalten oder absagen: {v3}': 'Your appointment at {v0}: {v1} ({v2}). Manage or cancel: {v3}',
  'Hier können Sie Ihren Termin bei {v0} buchen: {v1}': 'Book your appointment at {v0} here: {v1}',
  // outcomes (team)
  'Termin gebucht': 'Appointment booked',
  Weiterverbunden: 'Transferred',
  'Nachricht aufgenommen': 'Message taken',
  'Opportunity angelegt': 'Opportunity created',
  'Aufgabe angelegt': 'Task created',
  'Buchungslink per SMS': 'Booking link sent by text',
  'Fragen beantwortet': 'Questions answered',
  'Aufgelegt ohne Anliegen': 'Hung up without a request',
  Voicemail: 'Voicemail',
  'Limit erreicht': 'Limit reached',
  'Technischer Fehler': 'Technical error',
};
