"use client";

import React, {
  useRef,
  useState,
  useEffect,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import Editor, { OnMount } from "@monaco-editor/react";
import * as monacoNamespace from "monaco-editor";
import { Spin, Alert, Card } from "antd";
import debounce from "lodash/debounce";

import { PG_SIGNATURES } from "@/constants/postgres";
import { fetchSchema } from "@/lib/api/schema";

interface SchemaColumn {
  name: string;
  type: string;
}

type Schema = Record<string, SchemaColumn[]>;

interface SQLEditorProps {
  databaseId: number;
  query?: string;
  setQuery?: (sql: string) => void;
  initialValue?: string;
  onRun?: (sql: string) => Promise<any>;
  onResult?: (results: any[]) => void;
  onError?: (err: string) => void;
  editorHeight?: number;
}

export interface EditorHandle {
  addSQL: (sql: string) => void;
  runQuery: () => void;
  refreshSchema: () => void;
  getValue: () => string;
}

const SQLEditorUltimate = forwardRef<EditorHandle, SQLEditorProps>(
  (
    {
      databaseId,
      query = "",
      setQuery,
      initialValue,
      onRun,
      onResult,
      onError,
      editorHeight = 500,
    },
    ref,
  ) => {
    const editorRef =
      useRef<monacoNamespace.editor.IStandaloneCodeEditor | null>(null);
    const monacoRef = useRef<typeof monacoNamespace | null>(null);
    const workerRef = useRef<Worker | null>(null);

    const [schema, setSchema] = useState<Schema>({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [running, setRunning] = useState(false);

    // ---------------- Load Schema ----------------
    const loadSchema = useCallback(async () => {
      if (!databaseId) return;
      setLoading(true);
      setError(null);
      try {
        const data = await fetchSchema(databaseId);
        setSchema(data || {});
        if (workerRef.current)
          workerRef.current.postMessage({ type: "setSchema", schema: data });
      } catch (err: any) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Failed to fetch schema";
        setSchema({});
        setError(msg);
        onError?.(msg);
      } finally {
        setLoading(false);
      }
    }, [databaseId, onError]);

    useEffect(() => {
      loadSchema();
    }, [loadSchema]);
    // داخل مكوّن SQLEditorUltimate
    useEffect(() => {
      if (editorRef.current && query) {
        editorRef.current.setValue(query);
      }
    }, [query]);

    // ---------------- Theme ----------------
    const applyPgTheme = useCallback((monaco: typeof monacoNamespace) => {
      monaco.editor.defineTheme("pg-theme", {
        base: "vs-dark",
        inherit: true,
        rules: [
          { token: "keyword", foreground: "C586C0", fontStyle: "bold" },
          { token: "type", foreground: "4EC9B0" },
          { token: "function", foreground: "DCDCAA" },
          { token: "number", foreground: "B5CEA8" },
          { token: "string", foreground: "CE9178" },
          { token: "comment", foreground: "6A9955", fontStyle: "italic" },
          { token: "identifier", foreground: "9CDCFE" },
        ],
        colors: {
          "editor.background": "#1e1e2e",
          "editorLineNumber.foreground": "#858585",
          "editorCursor.foreground": "#ffffff",
        },
      });
      monaco.editor.setTheme("pg-theme");
    }, []);

    // ---------------- Hover ----------------
    const applyPgHover = useCallback(
      (monaco: typeof monacoNamespace, schemaData: Schema) => {
        monaco.languages.registerHoverProvider("sql", {
          provideHover: (model, position) => {
            const word = model.getWordAtPosition(position);
            if (!word) return null;
            const w = word.word.toUpperCase();

            if (PG_SIGNATURES[w]) {
              const sig = PG_SIGNATURES[w];
              return {
                range: new monacoNamespace.Range(
                  position.lineNumber,
                  word.startColumn,
                  position.lineNumber,
                  word.endColumn,
                ),
                contents: [
                  { value: `**${sig.label}**\n\n${sig.documentation}` },
                ],
              };
            }

            for (const [table, cols] of Object.entries(schemaData)) {
              const match = cols.find(
                (col) => w === `${table}.${col.name}`.toUpperCase(),
              );
              if (match)
                return {
                  range: new monacoNamespace.Range(
                    position.lineNumber,
                    word.startColumn,
                    position.lineNumber,
                    word.endColumn,
                  ),
                  contents: [
                    { value: `**${table}.${match.name}** : ${match.type}` },
                  ],
                };
            }
            return null;
          },
        });
      },
      [],
    );

    // ---------------- Lint ----------------
    const lintSQL = useCallback(
      (
        editor: monacoNamespace.editor.IStandaloneCodeEditor,
        monaco: typeof monacoNamespace,
      ) => {
        const debounced = debounce(() => {
          const code = editor.getValue();
          const markers: monacoNamespace.editor.IMarkerData[] = [];

          code.split("\n").forEach((line, idx) => {
            const u = line.toUpperCase();
            if (u.includes("SELECT") && !u.includes("FROM"))
              markers.push({
                severity: monaco.MarkerSeverity.Warning,
                message: "SELECT without FROM clause?",
                startLineNumber: idx + 1,
                startColumn: 1,
                endLineNumber: idx + 1,
                endColumn: line.length + 1,
              });
            if (u.includes("WHERE") && !code.toUpperCase().includes("FROM"))
              markers.push({
                severity: monaco.MarkerSeverity.Warning,
                message: "WHERE without FROM?",
                startLineNumber: idx + 1,
                startColumn: 1,
                endLineNumber: idx + 1,
                endColumn: line.length + 1,
              });
            if (/JOIN\s+\w+/i.test(line) && !code.toUpperCase().includes("ON"))
              markers.push({
                severity: monaco.MarkerSeverity.Warning,
                message: "JOIN without ON clause?",
                startLineNumber: idx + 1,
                startColumn: 1,
                endLineNumber: idx + 1,
                endColumn: line.length + 1,
              });
          });

          monaco.editor.setModelMarkers(
            editor.getModel()!,
            "sql-lint",
            markers,
          );
        }, 300);

        editor.onDidChangeModelContent(debounced);
      },
      [],
    );

    // ---------------- Editor Mount ----------------
    const handleEditorDidMount: OnMount = useCallback(
      (editor, monaco) => {
        editorRef.current = editor;
        monacoRef.current = monaco;
        applyPgTheme(monaco);
        applyPgHover(monaco, schema);
        lintSQL(editor, monaco);
      },
      [schema, applyPgHover, applyPgTheme, lintSQL],
    );

    // ---------------- Autocomplete Worker ----------------
    useEffect(() => {
      if (typeof window === "undefined" || !monacoRef.current) return;
      if (!workerRef.current)
        workerRef.current = new Worker(
          new URL("./autocomplete.worker.ts", import.meta.url),
          { type: "module" },
        );

      const worker = workerRef.current;
      const listenerMap = new Map<number, (e: MessageEvent) => void>();

      const disposable =
        monacoRef.current.languages.registerCompletionItemProvider("sql", {
          triggerCharacters: [" ", ".", "(", ","],
          provideCompletionItems: (model, position) =>
            new Promise((resolve) => {
              if (!schema || Object.keys(schema).length === 0)
                return resolve({ suggestions: [] });

              const requestId = Math.floor(Math.random() * 1e9);
              const word = model.getWordUntilPosition(position);
              const range = {
                startLineNumber: position.lineNumber,
                endLineNumber: position.lineNumber,
                startColumn: word.startColumn,
                endColumn: word.endColumn,
              };

              const handler = (e: MessageEvent) => {
                if (
                  e.data.type === "suggestions" &&
                  e.data.requestId === requestId
                ) {
                  resolve({
                    suggestions: e.data.suggestions.map((s: any) => ({
                      ...s,
                      range,
                    })),
                  });
                  worker.removeEventListener("message", handler);
                  listenerMap.delete(requestId);
                }
              };

              listenerMap.set(requestId, handler);
              worker.addEventListener("message", handler);
              worker.postMessage({
                type: "getSuggestions",
                prefix: word.word,
                requestId,
                schema,
                code: model.getValue(),
              });
            }),
        });

      return () => {
        disposable.dispose();
        listenerMap.forEach((h) => worker.removeEventListener("message", h));
      };
    }, [schema]);

    // ---------------- Run Query ----------------
    const run = useCallback(async () => {
      if (!onRun || !editorRef.current) return;
      setRunning(true);
      setError(null);
      try {
        const res = await onRun(editorRef.current.getValue());
        onResult?.(res || []);
      } catch (err: any) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Failed to execute query";
        setError(msg);
        onError?.(msg);
      } finally {
        setRunning(false);
      }
    }, [onRun, onResult, onError]);

    // ---------------- Expose API ----------------
    useImperativeHandle(ref, () => ({
      addSQL: (sql) => {
        editorRef.current?.setValue(
          (editorRef.current?.getValue() || "") + "\n" + sql,
        );
        editorRef.current?.focus();
      },
      runQuery: run,
      refreshSchema: loadSchema,
      getValue: () => editorRef.current?.getValue() || "",
    }));

    return (
      <div
        style={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <Card size="small" style={{ position: "relative" }}>
          <Spin spinning={loading} tip="Loading schema...">
            {error && (
              <Alert
                message={error}
                type="error"
                style={{ marginBottom: 10 }}
              />
            )}
            <Editor
              height={editorHeight}
              defaultLanguage="sql"
              defaultValue={initialValue || query}
              theme="pg-theme"
              onMount={handleEditorDidMount}
              onChange={(val) => setQuery?.(val || "")}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                lineNumbers: "on",
                automaticLayout: true,
                scrollBeyondLastLine: false,
              }}
            />
          </Spin>
        </Card>
        {running && <Spin tip="Executing query..." />}
      </div>
    );
  },
);

export default SQLEditorUltimate;
export type { SQLEditorProps };
