import { useT } from './i18n';

/**
 * Sources the server stores in German (messages.source, contacts.source), shown in the reader's language. The stored
 * value stays German (code compares it), only the label is translated.
 */
const STORED = new Set(['eingehend', 'Telefon', 'KI-Assistent', 'KI-Agent', 'Workflow', 'Live-Chat', 'Formular', 'Kurse', 'Terminbestätigung', 'KI-Terminbestätigung', 'Terminerinnerung', 'Terminabsage', 'Terminnachfassen', 'Vertrag', 'Angebot', 'Bestellbestätigung', 'Bestellung', 'Bewertungsanfrage', 'Begrüßung', 'Mahnwesen', 'Online-Shop', 'Warteliste', 'Webinar-Bestätigung', 'Webinar-Erinnerung', 'Zahlungslink', 'Gutschein', 'Kampagnen-Test', 'Testlauf', 'Kommentar-zu-DM', 'Story-Antwort', 'Zufriedenheit (CSAT)', 'SEPA-Vorabankündigung', 'Wissensdatenbank', 'Anruf', 'Anrufauswertung', 'Kunden-Freigabe', 'Leistungsmenü', 'Event-Tickets', 'Affiliate-Programm', 'KI-Telefonagent', 'KI-Entwurf', 'manuell', 'Zertifikate', 'Opportunity', 'Import (Community)', 'HubSpot-Import', 'Google Lead-Formular', 'Cloud-Anmeldung', 'CSV-Import', 'Online-Shop: Warenkorb abgebrochen', 'Stripe: Checkout abgebrochen', 'GHL-Import', 'Import']);

/** A stored source as a label: known German sources translated, anything else (a form name, a brand) as it is. */
export function useStoredLabel(): (value: string | null | undefined) => string {
  const t = useT('core');
  return (value) => (value && STORED.has(value) ? t(value) : (value ?? ''));
}
