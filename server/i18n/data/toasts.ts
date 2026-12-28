import type { DataDict } from '../data.js';

/**
 * Confirmations the server sends for the web app to show as a pop-up (toast): applying an AI workflow draft
 * (server/modules/wfai.ts), restoring a workflow version (wfx-tools.ts) and canvas board actions
 * (canvas-integrations.ts). Keys: the German texts in those files; see server/i18n/data.ts.
 */
export const TOAST_TEXTS: DataDict = {
  name: 'TOAST_TEXTS',
  en: {
    'Als Entwurf angelegt – noch nicht aktiv. Prüfen, testen und dann aktivieren.': 'Created as a draft and not active yet. Check it, test it, then activate it.',
    'Als Entwurf des Workflows gespeichert – veröffentlichen im Editor, wenn alles stimmt.': "Saved as the workflow's draft. Publish it in the editor when everything is right.",
    'Version {v0} liegt jetzt als Entwurf bereit – prüfen und veröffentlichen.': 'Version {v0} is now ready as a draft. Check it and publish it.',
    'Layout aufgeräumt (Raster)': 'Layout tidied up (grid)',
    'Layout aufgeräumt (Baum)': 'Layout tidied up (tree)',
    'Layout aufgeräumt (Fluss)': 'Layout tidied up (flow)',
    '{v0} Aufgaben angelegt': '{v0} tasks created',
  },
  es: {
    'Als Entwurf angelegt – noch nicht aktiv. Prüfen, testen und dann aktivieren.': 'Creado como borrador y todavía no activo. Revísalo, pruébalo y luego actívalo.',
    'Als Entwurf des Workflows gespeichert – veröffentlichen im Editor, wenn alles stimmt.': 'Guardado como borrador del workflow. Publícalo en el editor cuando todo esté bien.',
    'Version {v0} liegt jetzt als Entwurf bereit – prüfen und veröffentlichen.': 'La versión {v0} ya está lista como borrador. Revísala y publícala.',
    'Layout aufgeräumt (Raster)': 'Diseño ordenado (cuadrícula)',
    'Layout aufgeräumt (Baum)': 'Diseño ordenado (árbol)',
    'Layout aufgeräumt (Fluss)': 'Diseño ordenado (flujo)',
    '{v0} Aufgaben angelegt': '{v0} tareas creadas',
  },
};
