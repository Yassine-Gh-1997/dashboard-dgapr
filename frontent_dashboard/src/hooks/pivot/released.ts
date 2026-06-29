"use client";

import { getReport } from "@/lib/api/report";
import { useState, useEffect, useCallback } from "react";

export interface RowData extends Record<string, any> {}

function formatDate(d: Date): string {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");

  return `${d.getFullYear()}-${mm}-${dd}`;
}

interface ReportResponse {
  columns: string[];
  data: any[][];
}

export interface UsePivotDataReturn {
  data: RowData[];
  columns: string[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function usePivotData(
  startDate: Date | null,
  endDate: Date | null,
  fetchTrigger: number
): UsePivotDataReturn {
  const [data, setData] = useState<RowData[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!startDate || !endDate) return;

    setLoading(true);
    setError(null);

    try {
      const start_date = formatDate(startDate);
      const end_date = formatDate(endDate);

      const response: ReportResponse = await getReport(
        "RELEASED",
        {
          $1: start_date,
          $2: end_date,
        }
      );

      // تحويل rows إلى objects باستعمال أسماء الأعمدة
      const rows: RowData[] = response.data.map((row) =>
        Object.fromEntries(
          response.columns.map((col, index) => [
            col,
            row[index],
          ])
        )
      );

      setData(rows);
      setColumns(response.columns);
    } catch (err) {
      console.error("RELEASED report error:", err);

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
  }, [startDate, endDate]);

  useEffect(() => {
    if (fetchTrigger > 0) {
      fetchData();
    }
  }, [fetchTrigger, fetchData]);

  return {
    data,
    columns,
    loading,
    error,
    refetch: fetchData,
  };
}