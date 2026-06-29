// src/hooks/pivot/different_standard_hook.ts

import { getReport } from "@/lib/api/report";
import { useState, useEffect, useCallback } from "react";

export type RowData = Record<string, string | number | null>;

interface UseSdsDataResult {
  data: RowData[];
  columns: string[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

function formatDate(d: Date): string {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();

  return `${yyyy}-${mm}-${dd}`;
}

export function useSdsData(
  date: Date | null,
  trigger: number,
): UseSdsDataResult {
  const [data, setData] = useState<RowData[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!date) return;

    setLoading(true);
    setError(null);

    try {
      const dateStr = formatDate(date);

      const json = await getReport("DIFFERENT_STANDARDS", {
        1: dateStr,
      });

      const apiColumns: string[] = Array.isArray(json?.columns)
        ? json.columns
        : [];

      const apiData: any[][] = Array.isArray(json?.data)
        ? json.data
        : [];

      const rows: RowData[] = apiData.map((row) => {
        const obj: RowData = {};

        apiColumns.forEach((col, index) => {
          obj[col] = row[index] ?? null;
        });

        return obj;
      });

      setColumns(apiColumns);
      setData(rows);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطأ غير معروف"
      );

      setData([]);
      setColumns([]);
    } finally {
      setLoading(false);
    }
  }, [date, trigger]);

  useEffect(() => {
    if (trigger > 0) {
      fetchData();
    }
  }, [fetchData, trigger]);

  const refetch = useCallback(() => {
    fetchData();
  }, [fetchData]);

  return {
    data,
    columns,
    loading,
    error,
    refetch,
  };
}