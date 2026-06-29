export async function executeQuery(sql: string) {
  const res = await fetch('/query/run', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ sql })
  });
  return res.json();
}
