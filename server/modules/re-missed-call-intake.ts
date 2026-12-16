import type { App, Module } from '../core/app.js';

/**
 * Real estate workflow template "Missed call: text back, learn why they called, brief the agent".
 *
 * When a call is missed (trigger `call.missed`, from the telephony module), the contact gets one text asking what the call was
 * about: buying, selling, renting, or a specific listing, with budget, area and timeline. When they reply, the AI reads the reply
 * into contact fields (custom.re_*), writes a short summary as a note, tags the lead (buyer / seller / renter / landlord /
 * listing-inquiry) and gives the agent a callback task and a notification that already say why the person called. Without a reply
 * the agent still gets a callback task. The workflow is created as a draft from Automations > New workflow, so every text can be
 * edited before it goes live.
 *
 * Canada: the first text answers the person's own call (an inquiry), names the sender and says how to opt out (STOP), as CASL
 * expects. Inbound STOP already sets "Do not disturb" (services/messaging.ts).
 */

/** Contact fields the template fills (custom fields, key = what follows "custom."). */
export const INTAKE_FIELDS = [
  { name: 'lead_type', to: 'custom.re_lead_type', type: 'string', description: 'What the caller wants. Exactly one of: buyer, seller, renter, landlord, listing_inquiry, other. Use listing_inquiry when they ask about one specific property or listing.' },
  { name: 'listing', to: 'custom.re_listing', type: 'string', description: 'The specific property they ask about: street address, MLS number or Centris number, as written' },
  { name: 'price_range', to: 'custom.re_price_range', type: 'string', description: 'Budget, price range or rent they mention, with currency if given (e.g. "450k to 550k", "2,000/month")' },
  { name: 'areas', to: 'custom.re_areas', type: 'string', description: 'Cities, neighbourhoods or areas they mention (e.g. Gatineau, Chelsea, Orleans)' },
  { name: 'property_type', to: 'custom.re_property_type', type: 'string', description: 'Kind of property: house, condo, townhouse, duplex, plex, land, apartment, cottage' },
  { name: 'bedrooms', to: 'custom.re_bedrooms', type: 'number', description: 'Number of bedrooms wanted or offered' },
  { name: 'features', to: 'custom.re_features', type: 'string', description: 'Must-haves or features (garage, yard, near schools, waterfront, ...)' },
  { name: 'timeline', to: 'custom.re_timeline', type: 'string', description: 'When they want to buy, sell, move or rent (e.g. "this spring", "within 3 months", "July 1")' },
  { name: 'preapproved', to: 'custom.re_preapproved', type: 'boolean', description: 'Whether they say they are pre-approved for a mortgage' },
  { name: 'callback_time', to: 'custom.re_callback_time', type: 'string', description: 'When they prefer to be called back' },
] as const;

const LEAD_TAGS: [string, string][] = [
  ['buyer', 'buyer'],
  ['seller', 'seller'],
  ['renter', 'renter'],
  ['landlord', 'landlord'],
  ['listing_inquiry', 'listing-inquiry'],
];

const FIRST_TEXT =
  'Hi {{contact.first_name|there}}, sorry we missed your call! This is {{location.name}}. So we can help you right away when we call back, ' +
  'could you tell us what your call was about? For example: buying, selling or renting, a specific listing (address or MLS/Centris #), ' +
  'your price range, the area and your timeline. Reply STOP to opt out.';

const NOTIFY_BODY =
  '{{contact.name}} ({{contact.phone}}) called and replied by text.\n\n' +
  'Why they called:\n{{var.call_reason}}\n\n' +
  'Their reply:\n{{var.reply}}';

const TASK_DESCRIPTION =
  'Why they called:\n{{var.call_reason}}\n\n' +
  'Lead type: {{contact.custom.re_lead_type|?}}\n' +
  'Listing: {{contact.custom.re_listing|-}}\n' +
  'Price range: {{contact.custom.re_price_range|-}}\n' +
  'Areas: {{contact.custom.re_areas|-}}\n' +
  'Property type: {{contact.custom.re_property_type|-}}\n' +
  'Bedrooms: {{contact.custom.re_bedrooms|-}}\n' +
  'Must-haves: {{contact.custom.re_features|-}}\n' +
  'Timeline: {{contact.custom.re_timeline|-}}\n' +
  'Pre-approved: {{contact.custom.re_preapproved|-}}\n' +
  'Best time to call: {{contact.custom.re_callback_time|-}}\n\n' +
  'Their text:\n{{var.reply}}';

/** The steps of the template (without ids; the workflow module adds them). */
export function missedCallIntakeSteps(): Record<string, unknown>[] {
  return [
    { type: 'add_tag', tags: ['lead', 'missed-call'] },
    { type: 'send_sms', body: FIRST_TEXT },
    // Up to 4 hours for an answer; after the first text, wait 5 more minutes so a reply sent as several texts is read as one.
    { type: 'wait_reply', channel: 'sms', timeout_amount: 4, timeout_unit: 'hours', check_every: 5, gather_minutes: 5 },
    {
      type: 'if',
      match: 'all',
      conditions: [{ field: 'var.replied', op: 'equals', value: 'true' }],
      then: [
        {
          type: 'ai_extract',
          input: '{{var.reply}}',
          rows: INTAKE_FIELDS.map((f) => ({ name: f.name, description: f.description, type: f.type, to: f.to })),
        },
        {
          type: 'ai_summarize',
          input: 'A person called a real estate agent, the call was missed, and they answered this text about why they called:\n{{var.reply}}',
          style: 'bullets',
          language: 'English',
          save_to: 'var.call_reason',
          also_note: true,
        },
        ...LEAD_TAGS.map(([value, tag]) => ({
          type: 'if',
          match: 'all',
          conditions: [{ field: 'contact.custom.re_lead_type', op: 'equals', value }],
          then: [{ type: 'add_tag', tags: [tag] }],
          else: [],
        })),
        { type: 'add_tag', tags: ['missed-call-replied'] },
        { type: 'create_task', title: 'Call back {{contact.name}} ({{contact.phone}}): {{contact.custom.re_lead_type|lead}}', description: TASK_DESCRIPTION, due_in_days: 0 },
        { type: 'notify', subject: 'Missed call explained: {{contact.name}}', body: NOTIFY_BODY },
      ],
      else: [
        { type: 'create_task', title: 'Call back {{contact.name}} ({{contact.phone}}): missed call, no text reply yet', description: 'They called, we missed it and they have not answered our text within 4 hours. Call them back.', due_in_days: 0 },
      ],
    },
  ];
}

export const reMissedCallIntakeModule: Module = {
  name: 're-missed-call-intake',
  register(app: App) {
    app.services.workflowRecipes = {
      ...(app.services.workflowRecipes ?? {}),
      re_missed_call_intake: {
        name: 'Real estate: missed call, text to ask why, brief the agent',
        trigger: { type: 'call.missed', config: {} },
        settings: { allow_reentry: true },
        steps: missedCallIntakeSteps(),
      },
    };
  },
};
