export async function fetchTables() {
  const res = await fetch('/schema/tables');
  return res.json();
}
export async function fetchColumns(table: string) {
  const res = await fetch(`/schema/tables/${table}/columns`);
  return res.json();
}
