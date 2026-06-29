import { PG_KEYWORDS, PG_FUNCTIONS, PG_TYPES, PG_OPERATORS, PG_SNIPPETS, } from "@/constants/postgres";
import * as monaco from "monaco-editor";
let schema = {};
// -------------------- Helpers -------------------- //
const extractTablesAndAliases = (code) => {
    const regex = /\bFROM\s+([a-zA-Z0-9_]+)(?:\s+AS\s+([a-zA-Z0-9_]+)|\s+([a-zA-Z0-9_]+))?/gi;
    const result = {};
    let m;
    while ((m = regex.exec(code)) !== null) {
        const table = m[1];
        const alias = m[2] || m[3] || table;
        result[alias] = table;
    }
    return result;
};
const detectContext = (code) => {
    var _a;
    const tokens = code.trim().split(/\s+/);
    const last = (_a = tokens[tokens.length - 1]) === null || _a === void 0 ? void 0 : _a.toUpperCase();
    if (last === "SELECT")
        return "select";
    if (last === "FROM")
        return "from";
    if (last === "JOIN")
        return "join";
    if (last === "WHERE")
        return "where";
    return "default";
};
// -------------------- Worker -------------------- //
onmessage = (e) => {
    const msg = e.data;
    console.log("DATA==========", e.data);
    if (msg.type === "setSchema") {
        schema = msg.schema;
    }
    else if (msg.type === "getSuggestions") {
        const { prefix, requestId, schema: localSchema, code = "" } = msg;
        if (localSchema)
            schema = localSchema;
        const suggestions = [];
        const p = prefix.toLowerCase();
        const tablesWithAliases = extractTablesAndAliases(code);
        const activeTables = Object.values(tablesWithAliases);
        const context = detectContext(code);
        // ---------------- Keywords ----------------
        if (context === "default" || context === "where") {
            PG_KEYWORDS.forEach((k) => k.toLowerCase().startsWith(p) &&
                suggestions.push({
                    label: k,
                    kind: monaco.languages.CompletionItemKind.Keyword,
                    insertText: k,
                }));
        }
        // ---------------- Functions ----------------
        if (context === "select" || context === "where") {
            PG_FUNCTIONS.forEach((fn) => fn.toLowerCase().startsWith(p) &&
                suggestions.push({
                    label: fn,
                    kind: monaco.languages.CompletionItemKind.Function,
                    insertText: fn + "()",
                    detail: "function",
                }));
        }
        // ---------------- Types ----------------
        PG_TYPES.forEach((t) => t.toLowerCase().startsWith(p) &&
            suggestions.push({
                label: t,
                kind: monaco.languages.CompletionItemKind.TypeParameter,
                insertText: t,
                detail: "type",
            }));
        // ---------------- Operators ----------------
        if (context === "where") {
            PG_OPERATORS.forEach((op) => op.toLowerCase().startsWith(p) &&
                suggestions.push({
                    label: op,
                    kind: monaco.languages.CompletionItemKind.Operator,
                    insertText: op,
                }));
        }
        // ---------------- After SELECT: * + columns ----------------
        if (context === "select") {
            suggestions.push({
                label: "*",
                kind: monaco.languages.CompletionItemKind.Keyword,
                insertText: "*",
                detail: "All columns",
            });
            Object.entries(schema).forEach(([table, cols]) => {
                cols.forEach((col) => {
                    suggestions.push({
                        label: col.name,
                        kind: monaco.languages.CompletionItemKind.Field,
                        insertText: col.name,
                        detail: `${table}.${col.type}`,
                    });
                });
            });
        }
        // ---------------- Tables & Columns ----------------
        Object.entries(schema).forEach(([table, cols]) => {
            // Suggest table names in FROM/JOIN
            if ((context === "from" || context === "join") &&
                table.toLowerCase().startsWith(p)) {
                suggestions.push({
                    label: table,
                    kind: monaco.languages.CompletionItemKind.Class,
                    insertText: table,
                });
            }
            // Suggest columns
            const tableIsActive = activeTables.includes(table);
            cols.forEach((col) => {
                const full = `${table}.${col.name}`;
                if (full.toLowerCase().startsWith(p)) {
                    suggestions.push({
                        label: full,
                        kind: monaco.languages.CompletionItemKind.Field,
                        insertText: full,
                        detail: col.type,
                    });
                }
                // If table is active, also suggest plain column names
                if (tableIsActive && col.name.toLowerCase().startsWith(p)) {
                    suggestions.push({
                        label: col.name,
                        kind: monaco.languages.CompletionItemKind.Field,
                        insertText: col.name,
                        detail: `${table}.${col.type}`,
                    });
                }
            });
        });
        // ---------------- Aliases ----------------
        Object.entries(tablesWithAliases).forEach(([alias, table]) => {
            const cols = schema[table] || [];
            cols.forEach((col) => {
                const aliased = `${alias}.${col.name}`;
                if (aliased.toLowerCase().startsWith(p)) {
                    suggestions.push({
                        label: aliased,
                        kind: monaco.languages.CompletionItemKind.Field,
                        insertText: aliased,
                        detail: `${table}.${col.type}`,
                    });
                }
            });
        });
        // ---------------- Alias dot (u.) support ----------------
        const aliasDotMatch = code.match(/(\w+)\.$/);
        if (aliasDotMatch) {
            const alias = aliasDotMatch[1];
            const table = tablesWithAliases[alias];
            if (table && schema[table]) {
                schema[table].forEach((col) => {
                    suggestions.push({
                        label: col.name,
                        kind: monaco.languages.CompletionItemKind.Field,
                        insertText: col.name,
                        detail: `${alias}.${col.type}`,
                    });
                });
            }
        }
        // ---------------- Snippets ----------------
        PG_SNIPPETS.forEach((s) => s.label.toLowerCase().startsWith(p) &&
            suggestions.push({
                label: s.label,
                kind: monaco.languages.CompletionItemKind.Snippet,
                insertText: s.insertText,
                documentation: s.detail,
            }));
        // ---------------- Sorting ----------------
        const kindOrder = [
            monaco.languages.CompletionItemKind.Class, // tables
            monaco.languages.CompletionItemKind.Field, // columns
            monaco.languages.CompletionItemKind.Function,
            monaco.languages.CompletionItemKind.TypeParameter,
            monaco.languages.CompletionItemKind.Keyword,
            monaco.languages.CompletionItemKind.Operator,
            monaco.languages.CompletionItemKind.Snippet,
        ];
        suggestions.sort((a, b) => {
            var _a, _b, _c, _d;
            const ka = kindOrder.indexOf(a.kind);
            const kb = kindOrder.indexOf(b.kind);
            if (ka !== kb)
                return ka - kb;
            // boost local columns (from active tables)
            if (((_a = a.detail) === null || _a === void 0 ? void 0 : _a.startsWith(activeTables[0] || "")) &&
                !((_b = b.detail) === null || _b === void 0 ? void 0 : _b.startsWith(activeTables[0] || "")))
                return -1;
            if (!((_c = a.detail) === null || _c === void 0 ? void 0 : _c.startsWith(activeTables[0] || "")) &&
                ((_d = b.detail) === null || _d === void 0 ? void 0 : _d.startsWith(activeTables[0] || "")))
                return 1;
            return a.label.localeCompare(b.label);
        });
        postMessage({
            type: "suggestions",
            suggestions,
            requestId,
        });
    }
};
