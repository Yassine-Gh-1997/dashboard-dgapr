import axios from "axios";

const API_URL = "http://localhost:8000/schema";

// جلب كل الجداول والأعمدة لقاعدة بيانات معينة
export async function fetchSchema(databaseId: number) {
  const res = await axios.get(`${API_URL}/${databaseId}`);
  return res.data;
}

// جلب أعمدة جدول معين داخل قاعدة بيانات معينة
export async function fetchColumnsDynamic(databaseId: number, table: string) {
  if (!table) return [];
  try {
    const res = await axios.get(`${API_URL}/${databaseId}/table/${table}`);
    return res.data; // [{ name: 'id', type: 'integer' }, ...]
  } catch (err) {
    console.error("Failed to fetch columns for table:", table, err);
    return [];
  }
}
