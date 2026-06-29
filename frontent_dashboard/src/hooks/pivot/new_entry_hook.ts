/**
 * usePivotData.ts
 * ───────────────
 * Fetches ONLY when fetchTrigger increments.
 */
"use client";

import { getReport } from "@/lib/api/report";
import { useState, useEffect, useCallback } from "react";

export interface RowData extends Record<string, any> {}

function formatDate(d: Date): string {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");

  return `${d.getFullYear()}-${mm}-${dd}`;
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

      const json: RowData[] = await getReport("NEW_ENTRY", {
        $1: start_date,
        $2: end_date,
      });

      setData(json);
      setColumns(json.length > 0 ? Object.keys(json[0]) : []);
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