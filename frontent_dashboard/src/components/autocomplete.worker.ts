import { PG_KEYWORDS, PG_FUNCTIONS, PG_TYPES, PG_OPERATORS, PG_SNIPPETS } from "@/constants/postgres";

interface Suggestion { label: string; kind: number; insertText: string; documentation?: string; detail?: string; }
interface SetSchemaMessage { type: "setSchema"; schema: Record<string, { name: string; type: string }[]>; }
interface GetSuggestionsMessage { type: "getSuggestions"; prefix: string; requestId: number; schema?: Record<string, { name: string; type: string }[]>; code?: string; }
interface SuggestionsMessage { type: "suggestions"; suggestions: Suggestion[]; requestId: number; }
type WorkerMessage = SetSchemaMessage | GetSuggestionsMessage;

let schema: Record<string, { name: string; type: string }[]> = {};

const extractTablesInFrom = (code: string) => {
  const tables: string[] = [];
  const regex = /\bFROM\s+([a-zA-Z0-9_]+)/gi;
  let m;
  while ((m = regex.exec(code)) !== null) { tables.push(m[1]); }
  return tables;
};

onmessage = (e: MessageEvent<WorkerMessage>) => {
  const msg = e.data;
  if (msg.type === "setSchema") schema = msg.schema;
  else if (msg.type === "getSuggestions") {
    const { prefix, requestId, schema: localSchema, code } = msg;
    if (localSchema) schema = localSchema;
    const suggestions: Suggestion[] = [];
    const p = prefix.toLowerCase();
    const activeTables = code ? extractTablesInFrom(code) : [];

    // Keywords
    PG_KEYWORDS.forEach(k => k.toLowerCase().startsWith(p) && suggestions.push({ label: k, kind: 14, insertText: k }));

    // Functions
    PG_FUNCTIONS.forEach(fn => fn.toLowerCase().startsWith(p) && suggestions.push({ label: fn, kind: 3, insertText: fn + "()" }));

    // Types
    PG_TYPES.forEach(t => t.toLowerCase().startsWith(p) && suggestions.push({ label: t, kind: 6, insertText: t }));

    // Operators
    PG_OPERATORS.forEach(op => op.toLowerCase().startsWith(p) && suggestions.push({ label: op, kind: 14, insertText: op }));

    // Tables & Columns
    Object.entries(schema).forEach(([table, cols]) => {
      if (table.toLowerCase().startsWith(p)) suggestions.push({ label: table, kind: 7, insertText: table });
      const targetCols = activeTables.length > 0 && activeTables.includes(table) ? cols : cols;
      targetCols.forEach(col => {
        const f = `${table}.${col.name}`;
        if (f.toLowerCase().startsWith(p)) suggestions.push({ label: f, kind: 8, insertText: f, detail: col.type });
      });
    });

    // Smart snippets
    PG_SNIPPETS.forEach(s => s.label.toLowerCase().startsWith(p) && suggestions.push({ label: s.label, kind: 15, insertText: s.insertText, documentation: s.detail }));

    const kindOrder = [14, 3, 6, 7, 8, 15];
    suggestions.sort((a, b) => kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind) || a.label.localeCompare(b.label));

    postMessage({ type: "suggestions", suggestions, requestId } as SuggestionsMessage);
  }
};
