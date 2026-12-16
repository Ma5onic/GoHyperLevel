/**
 * Canvas template "AI + Twilio integrations": how the AI phone agent, the inbox agents, conversation intelligence, the AI
 * tools (custom agents, MCP, AI providers) and Twilio pass work to each other, plus a frame of integration ideas for real
 * estate agents.
 *
 * One row per flow (inbound call, missed call, texts and chat, after the call, outbound AI call, AI tools), read left to
 * right. Arrows only join neighbours in the same row, so no arrow crosses a box or runs along another arrow. Every box
 * starts with the system it belongs to in capitals (PERSON, TWILIO, AI, CRM, AUTOMATION), so the board also reads when it
 * is printed in black and white; the fill colours repeat that for the screen. Every box names a part that exists in the app.
 *
 * The texts are English: the board is written for the Canadian real estate edition. Pure code (also used in the browser).
 */

import { type CanvasElement, STICKY_COLORS } from './canvas-model.js';

type Pt = { x: number; y: number };
type Sys = 'person' | 'twilio' | 'ai' | 'crm' | 'auto';

const SYSTEMS: Record<Sys, { tag: string; legend: string; fill: string; stroke: string; radius: number }> = {
  person: { tag: 'PERSON', legend: 'Person (buyer, seller, tenant)', fill: '#dbe4ff', stroke: '#4263eb', radius: 46 },
  twilio: { tag: 'TWILIO', legend: 'Twilio (phone + SMS)', fill: '#ffe3e3', stroke: '#e03131', radius: 0 },
  ai: { tag: 'AI', legend: 'AI agents, AI voice, AI tools', fill: '#f3d9fa', stroke: '#ae3ec9', radius: 14 },
  crm: { tag: 'CRM', legend: 'CRM data', fill: '#d3f9d8', stroke: '#2f9e44', radius: 6 },
  auto: { tag: 'AUTOMATION', legend: 'Workflows + automations', fill: '#ffe8cc', stroke: '#f76707', radius: 6 },
};

/** [title, subtitle, boxes]; every box is [system, text]. */
const FLOWS: [string, string, [Sys, string][]][] = [
  [
    '1. Inbound call',
    'The AI answers and books',
    [
      ['person', 'Buyer or seller calls\nyour number or a\nlisting-sign number'],
      ['twilio', 'Phone number + tracking\nnumber (DNI), phone\nmenu (IVR), hours'],
      ['twilio', 'Voice webhook +\nMedia Stream\n(live call audio)'],
      ['ai', 'AI phone agent\nown voice: speech-to-text\n+ text-to-speech'],
      ['ai', 'AI booking tools\nfinds a free slot,\nbooks the showing'],
      ['crm', 'Calendar + contact\nshowing booked,\nSMS confirmation'],
    ],
  ],
  [
    '2. Missed call',
    'Find out why they called',
    [
      ['person', 'Nobody answers\ncaller hangs up or\nleaves a voicemail'],
      ['twilio', 'Recording + voicemail\ntranscribed'],
      ['auto', 'Workflow trigger\nmissed call or\nvoicemail'],
      ['auto', 'Send SMS step (Twilio)\n"Sorry we missed you,\nhow can we help?"'],
      ['ai', 'AI extract step\nreason, budget, area\nfrom the reply'],
      ['crm', 'Contact fields + task\nyou see why they\ncalled before calling back'],
    ],
  ],
  [
    '3. Texts + chat',
    'Instant answers, day and night',
    [
      ['person', 'Texts or chats\n"Is 12 Main St\nstill available?"'],
      ['twilio', 'Twilio SMS\n(also website chat,\nFacebook, Instagram)'],
      ['ai', 'Inbox auto-reply agent\nanswers from the\nlisting details'],
      ['ai', 'AI booking tools\noffers showing times'],
      ['crm', 'Conversations inbox\n+ contact timeline'],
    ],
  ],
  [
    '4. After the call',
    'Notes and next steps write themselves',
    [
      ['twilio', 'Call recording\n(two-channel)'],
      ['ai', 'Conversation intelligence\ntranscript, summary,\nobjections, action items'],
      ['ai', 'Call scorecard\nAI pre-scores,\nmanager reviews'],
      ['crm', 'Pipeline deal\ncall notes'],
      ['crm', 'Tasks + follow-up\ndates from the\naction items'],
    ],
  ],
  [
    '5. Outbound AI call',
    'Reminders and follow-ups by phone',
    [
      ['auto', 'Workflow or custom\nAI agent on a schedule\n(reminder, follow-up)'],
      ['crm', 'Consent ledger + Do\nNot Disturb, checked\nbefore dialing (CASL)'],
      ['ai', 'AI outbound caller\ngoal + script\n(qualify, book, remind)'],
      ['twilio', 'Twilio call with\nanswering machine\ndetection'],
      ['person', 'Contact picks up\nor gets a voicemail'],
      ['auto', 'Trigger: AI call ended\nanswered, booked,\nno answer, voicemail'],
    ],
  ],
  [
    '6. AI tools',
    'Your own AI works the CRM',
    [
      ['ai', 'AI providers (BYOK)\ncloud or local\nllama.cpp / Ollama'],
      ['ai', 'HyperLevel Agent +\ncustom AI agents\ntools, schedules'],
      ['auto', 'MCP endpoint /mcp\n340+ tools for Claude,\nCodex, Hermes'],
      ['crm', 'All CRM data\ncontacts, deals,\ntasks, calendar'],
    ],
  ],
];

const IDEAS: [string, string][] = [
  ['Listing-sign numbers: every listing gets its own tracking number, so each call is tied to that property.', STICKY_COLORS.gelb],
  ['Missed-call text-back that asks why they called, and AI fills "reason for call" before you call back.', STICKY_COLORS.gelb],
  ['AI phone agent asks the pre-qualifying questions, then books the showing in your calendar.', STICKY_COLORS.blau],
  ['AI extract pulls price range, area, beds and timeline from every call and text into the contact.', STICKY_COLORS.blau],
  ['After each showing: SMS asking for feedback, AI sums it up for the seller report.', STICKY_COLORS.gruen],
  ['Voicemail is transcribed, summarized and turned into a task with a callback time.', STICKY_COLORS.gruen],
  ['Bilingual phone menu: 1 for English, 2 pour le français.', STICKY_COLORS.lila],
  ['Outbound AI reminder calls for showings and open houses, only with recorded consent (CASL).', STICKY_COLORS.rosa],
  ['Landlords: the SMS agent pre-screens rental enquiries (move-in date, pets, income) and books viewings.', STICKY_COLORS.orange],
  ['"Is it still available?" texts get an instant answer with listing details and a booking link.', STICKY_COLORS.orange],
  ['Lead score jumps when a caller mentions pre-approval, and your phone gets a push alert.', STICKY_COLORS.lila],
  ['Ask from your phone over MCP: "Who called about 12 Main St this week?"', STICKY_COLORS.grau],
];

const LABEL_W = 250;
const BOX_W = 240;
const BOX_H = 104;
const GAP = 64;
const ROW_H = 150;
const ROW_GAP = 26;
const COLS = Math.max(...FLOWS.map(([, , b]) => b.length));

export function buildAiTwilioTemplate(newId: () => string, o: Pt): CanvasElement[] {
  const out: CanvasElement[] = [];
  const el = (e: Partial<CanvasElement> & Pick<CanvasElement, 'type' | 'x' | 'y' | 'w' | 'h'>): CanvasElement => {
    const x = { id: newId(), ...e } as CanvasElement;
    out.push(x);
    return x;
  };
  const width = LABEL_W + COLS * BOX_W + (COLS - 1) * GAP + 40;

  el({ type: 'text', x: o.x, y: o.y, w: 1400, h: 46, text: 'How the AI agents, AI voice, AI tools and Twilio work together', fontSize: 36, bold: true, color: '#1e1e1e' });
  el({ type: 'text', x: o.x, y: o.y + 56, w: 1300, h: 50, text: 'One row per flow, read left to right. Each box starts with the system it belongs to.\nNew integrations are new boxes or new rows.', fontSize: 18, color: '#495057' });

  // legend: one swatch per system, with its tag
  const lx = o.x + width - 330;
  (Object.values(SYSTEMS)).forEach((s, i) => {
    const y = o.y + i * 26;
    el({ type: 'rect', x: lx, y, w: 22, h: 18, radius: Math.min(s.radius, 9), fill: s.fill, stroke: s.stroke, strokeWidth: 2 });
    el({ type: 'text', x: lx + 32, y: y - 1, w: 300, h: 20, text: `${s.tag}: ${s.legend}`, fontSize: 15, color: '#343a40' });
  });

  const top = o.y + 160;
  FLOWS.forEach(([title, sub, boxes], r) => {
    const y = top + r * (ROW_H + ROW_GAP);
    el({ type: 'rect', x: o.x, y, w: width, h: ROW_H, radius: 16, fill: '#f8f9fa', stroke: '#dee2e6', strokeWidth: 1.5, z: -10 });
    el({ type: 'text', x: o.x + 24, y: y + 40, w: LABEL_W - 40, h: 30, text: title, fontSize: 22, bold: true, color: '#1e1e1e' });
    el({ type: 'text', x: o.x + 24, y: y + 76, w: LABEL_W - 40, h: 44, text: sub, fontSize: 15, color: '#495057' });
    let prev: CanvasElement | null = null;
    boxes.forEach(([sys, text], c) => {
      const s = SYSTEMS[sys];
      const box = el({ type: 'rect', x: o.x + LABEL_W + c * (BOX_W + GAP), y: y + (ROW_H - BOX_H) / 2, w: BOX_W, h: BOX_H, radius: s.radius, fill: s.fill, stroke: s.stroke, strokeWidth: 2, text: `${s.tag}\n${text}`, fontSize: 15, color: '#1e1e1e' });
      if (prev) {
        const ax = prev.x + prev.w;
        const ay = prev.y + prev.h / 2;
        el({ type: 'arrow', x: ax, y: ay, w: GAP, h: 0, points: [[0, 0], [GAP, 0]], start: { id: prev.id, anchor: [1, 0.5] }, end: { id: box.id, anchor: [0, 0.5] }, stroke: '#343a40', strokeWidth: 2.5, route: 'straight', endHead: 'arrow', z: -1 });
      }
      prev = box;
    });
  });

  // integration ideas
  const iy = top + FLOWS.length * (ROW_H + ROW_GAP) + 70;
  const perRow = 6;
  const sz = 230;
  const gap = (width - 80 - perRow * sz) / (perRow - 1);
  const ideaRows = Math.ceil(IDEAS.length / perRow);
  const idf = el({ type: 'frame', x: o.x, y: iy, w: width, h: 110 + ideaRows * (sz + 30), name: 'Integration ideas for realtors', fill: '#ffffff', z: -1000 });
  el({ type: 'icon', x: o.x + 40, y: iy + 32, w: 36, h: 36, icon: 'lightbulb', stroke: '#f08c00', frameId: idf.id });
  el({ type: 'text', x: o.x + 88, y: iy + 34, w: 1200, h: 34, text: 'Integration ideas for realtors (add your own notes)', fontSize: 26, bold: true, color: '#1e1e1e', frameId: idf.id });
  IDEAS.forEach(([text, color], i) => {
    el({ type: 'sticky', x: o.x + 40 + (i % perRow) * (sz + gap), y: iy + 100 + Math.floor(i / perRow) * (sz + 30), w: sz, h: sz, text, fill: color, fontSize: 16, frameId: idf.id });
  });
  return out;
}
