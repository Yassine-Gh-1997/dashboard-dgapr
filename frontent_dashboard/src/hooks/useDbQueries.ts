import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as api from "@/lib/api/db_queries/fetchers";
import { DatabaseOut, DatabaseCreate, DatabaseUpdate, QueryOut, QueryCreate, QueryUpdate, PaginatedResponse } from "@/lib/api/db_queries/types";

// 1️⃣ استيراد useAuth لربط وحماية كاش المستخدم الحالي
import { useAuth } from "@/context/AuthContext"; 

// ---------------- Databases ----------------

export function useDatabases(params?: any) {
  const { user } = useAuth(); 

  return useQuery<PaginatedResponse<DatabaseOut>, Error>({
    // تأمين الكاش بمعرف المستخدم الحالي
    queryKey: ["databases", user?.id, params],
    queryFn: () => api.fetchDatabases(params),
    staleTime: 30_000,
    enabled: !!user, // لا يتم التمكين إلا بعد التحقق من وجود المستخدم
  });
}

export function useDatabase(id: number | null) {
  const { user } = useAuth(); 

  return useQuery<DatabaseOut, Error>({
    queryKey: ["database", user?.id, id],
    queryFn: () => api.fetchDatabase(id as number),
    enabled: id !== null && !!user, // تأكيد وجود الـ ID والـ user معاً قبل القراءة
  });
}

export function useCreateDatabase() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (payload: DatabaseCreate) => api.createDatabase(payload),
    onSuccess: () => {
      // تحديث كاش قواعد البيانات الخاص بهذا المستخدم فقط
      qc.invalidateQueries({ queryKey: ["databases", user?.id] });
    },
  });
}

export function useUpdateDatabase() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: DatabaseUpdate }) => api.updateDatabase(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["databases", user?.id] });
    },
  });
}

export function useDeleteDatabase() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (id: number) => api.deleteDatabase(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["databases", user?.id] });
    },
  });
}

// -------- Get Queries -------- //

export function useQueries(params: {
  db_id?: number;
  skip?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_order?: string;
}) {
  const { user } = useAuth();

  return useQuery<PaginatedResponse<QueryOut>, Error>({
    // حماية كاش الاستعلامات التابعة لقواعد البيانات بربطها بالـ user id
    queryKey: ["queries", user?.id, params],
    queryFn: async () => {
      if (!params.db_id) throw new Error("db_id is required");
      return api.fetchQueries(params);
    },
    enabled: !!params.db_id && !!user, // التحقق من الحساب ووجود معرف قاعدة البيانات أولاً
  });
}

// -------- Create Query -------- //

export function useCreateQuery() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation<QueryOut, Error, QueryCreate>({
    mutationFn: api.createQuery,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["queries", user?.id], exact: false });
    },
  });
}

// -------- Update Query -------- //

export function useUpdateQuery() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation<QueryOut, Error, { id: number; payload: QueryUpdate }>({
    mutationFn: ({ id, payload }) => api.updateQuery(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["queries", user?.id], exact: false });
    },
  });
}

// -------- Delete Query -------- //

export function useDeleteQuery() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation<void, Error, number>({
    mutationFn: api.deleteQuery,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["queries", user?.id], exact: false });
    },
  });
}