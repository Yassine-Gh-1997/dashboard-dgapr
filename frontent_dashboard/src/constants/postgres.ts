export const PG_KEYWORDS: string[] = [
  "SELECT","FROM","WHERE","INSERT","INTO","VALUES","UPDATE","SET","DELETE","JOIN",
  "LEFT","RIGHT","FULL","INNER","OUTER","ON","AS","DISTINCT","GROUP","BY","ORDER",
  "HAVING","LIMIT","OFFSET","CREATE","TABLE","VIEW","INDEX","SEQUENCE","TRIGGER",
  "FUNCTION","PROCEDURE","CAST","ALTER","DROP","PRIMARY","KEY","FOREIGN","REFERENCES",
  "CHECK","DEFAULT","NOT","NULL","UNIQUE","CONSTRAINT","RETURNING","WITH","UNION",
  "EXCEPT","INTERSECT","ALL","ANY","SOME","EXISTS","IN","BETWEEN","LIKE","ILIKE",
  "IS","TRUE","FALSE","GRANT","REVOKE","COMMENT","ANALYZE","VACUUM","CLUSTER","EXPLAIN"
];

export const PG_TYPES: string[] = [
  "SMALLINT","INTEGER","BIGINT","DECIMAL","NUMERIC","REAL","DOUBLE PRECISION",
  "SERIAL","BIGSERIAL","MONEY","CHAR","VARCHAR","TEXT","UUID","BYTEA","BOOLEAN",
  "DATE","TIME","TIMESTAMP","TIMESTAMPTZ","INTERVAL","JSON","JSONB","XML","ARRAY",
  "CIDR","INET","MACADDR","BIT","VARBIT","ENUM"
];

export const PG_FUNCTIONS: string[] = [
  "COUNT","SUM","AVG","MIN","MAX","NOW","CURRENT_DATE","CURRENT_TIMESTAMP",
  "AGE","EXTRACT","DATE_PART","DATE_TRUNC","COALESCE","NULLIF","GREATEST","LEAST",
  "TO_CHAR","TO_DATE","TO_TIMESTAMP","LOWER","UPPER","INITCAP","LENGTH","SUBSTRING",
  "TRIM","REPLACE","POSITION","ARRAY_AGG","STRING_AGG","JSON_AGG","ROW_TO_JSON",
  "TO_JSON","TO_JSONB","RANK","DENSE_RANK","ROW_NUMBER","PG_SLEEP","PG_TYPEOF",
  "FORMAT","PG_COLUMN_SIZE","PG_TABLE_SIZE"
];

export const PG_OPERATORS: string[] = [
  "=","!=","<>","<","<=",">",">=","AND","OR","NOT","IN","ANY","ALL",
  "LIKE","ILIKE","SIMILAR TO","IS NULL","IS NOT NULL","||","&&","+","-","*","/","%"
];

export const PG_SNIPPETS = [
  { label: "sel", insertText: "SELECT * FROM ${1:table} WHERE ${2:condition};", detail: "Snippet: SELECT" },
  { label: "ins", insertText: "INSERT INTO ${1:table} (${2:columns}) VALUES (${3:values});", detail: "Snippet: INSERT" },
  { label: "upd", insertText: "UPDATE ${1:table} SET ${2:column} = ${3:value} WHERE ${4:condition};", detail: "Snippet: UPDATE" },
  { label: "del", insertText: "DELETE FROM ${1:table} WHERE ${2:condition};", detail: "Snippet: DELETE" },
  { label: "ctt", insertText: "CREATE TABLE ${1:table} (\n  ${2:column} ${3:type}\n);", detail: "Snippet: CREATE TABLE" }
];

export const PG_SIGNATURES: Record<string, { label: string; documentation: string }> = {
  "SUBSTRING": { label: "SUBSTRING(string FROM start [FOR count])", documentation: "Extracts substring starting at start for count characters." },
  "AGE": { label: "AGE(timestamp, timestamp)", documentation: "Calculates the age between two timestamps." },
  "EXTRACT": { label: "EXTRACT(field FROM source)", documentation: "Extracts subfield (like year or hour) from date/time value." },
  "COALESCE": { label: "COALESCE(value [, ...])", documentation: "Returns the first non-null value." },
  "NULLIF": { label: "NULLIF(value1, value2)", documentation: "Returns null if value1 equals value2." }
};
