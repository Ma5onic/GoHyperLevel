import { contentLang, type ContentLang } from './content.js';
import { AGENT_TOOLS_PROMPT_EN } from './agent-tools-prompt-en.js';

/**
 * The language of what the AI agent's model reads: its system prompt, the safety rules, the notes of the tool loop and
 * the descriptions of the tools. German when the app runs in German (PGHL_LANGUAGE de, the default), English otherwise:
 * a model follows instructions best in the language they are written in, and smaller (local) models are easily confused
 * by German instructions with an English answer. Nothing stored changes: the German texts stay in the code and in the
 * database, and a German installation gets exactly the prompt it always had.
 */
export const promptEnglish = (lang: ContentLang = contentLang()): boolean => lang !== 'de';

/** The German or the English text of the prompt, by the content language. */
export const pl = (de: string, en: string, lang: ContentLang = contentLang()): string => (promptEnglish(lang) ? en : de);

/** A tool's description or a parameter hint as the model reads it; an unknown text stays as it is. */
export function toolPromptText(de: string, lang: ContentLang = contentLang()): string {
  if (!promptEnglish(lang) || !de) return de;
  return Object.hasOwn(AGENT_TOOLS_PROMPT_EN, de) ? AGENT_TOOLS_PROMPT_EN[de] : de;
}

/** A tool's input schema with every `description` in the prompt language (property names, enums and defaults stay). */
export function toolPromptSchema<T>(schema: T, lang: ContentLang = contentLang()): T {
  if (!promptEnglish(lang)) return schema;
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (!v || typeof v !== 'object') return v;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'description' && typeof x === 'string' ? toolPromptText(x, lang) : walk(x)]));
  };
  return walk(schema) as T;
}
