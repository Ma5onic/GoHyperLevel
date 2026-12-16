/**
 * English for texts the server stores in German and shows later (team inbox timeline). Translated when they are read,
 * for whoever reads them (stored.ts), so the stored German stays as it is. `{v0}` … stand for values.
 */
export const STORED_EN: Record<string, string> = {
  // who changed something
  Antwort: 'Reply',
  'Neue Nachricht': 'New message',
  Automatik: 'Automation',
  Automation: 'Automation',
  System: 'System',
  Workflow: 'Workflow',
  // assignment
  'Antwort → {v0}': 'Reply → {v0}',
  'Neue Nachricht → {v0}': 'New message → {v0}',
  'Automatik → {v0}': 'Automation → {v0}',
  'System → {v0}': 'System → {v0}',
  'Workflow → {v0}': 'Workflow → {v0}',
  '{v0} → niemand': '{v0} → nobody',
  niemand: 'nobody',
  'Team {v0}': 'Team {v0}',
  'hat geantwortet': 'replied',
  'Antwort gesendet': 'reply sent',
  'Zuständig am Kontakt': 'owner of the contact',
  'Neu zugewiesen, weil die bisherige Person abwesend ist': 'Reassigned because the previous person is away',
  // status, priority, snooze, SLA
  'Status: {v0} → {v1}': 'Status: {v0} → {v1}',
  'Priorität: {v0} → {v1}': 'Priority: {v0} → {v1}',
  Offen: 'Open',
  'Wartet auf Kontakt': 'Waiting on contact',
  Erledigt: 'Done',
  Niedrig: 'Low',
  Normal: 'Normal',
  Hoch: 'High',
  Dringend: 'Urgent',
  'Zurückgestellt bis {v0}': 'Snoozed until {v0}',
  'Zurückstellen aufgehoben': 'Snooze cancelled',
  'Erste Antwort überfällig (fällig {v0})': 'First reply overdue (due {v0})',
  'Weitere Antwort überfällig (fällig {v0})': 'Next reply overdue (due {v0})',
};
