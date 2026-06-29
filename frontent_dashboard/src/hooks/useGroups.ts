import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchGroups, fetchGroup, createGroup, updateGroup, deleteGroup, fetchGroupUsers, fetchGroupResources, getGroups } from "@/lib/api/groups";
import { Group, GroupCreate, GroupUpdate, PaginatedResponse, ListGroupsParams, GroupRead } from "@/lib/api/types";

// 1️⃣ استيراد useAuth من سياق الحماية الخاص بك
import { useAuth } from "@/context/AuthContext"; 

// -------------------- Query Hooks --------------------

export function useGroups(params: ListGroupsParams) {
  // 2️⃣ جلب بيانات المستخدم الحالي داخل الـ Hook
  const { user } = useAuth(); 

  return useQuery<PaginatedResponse<GroupRead>>({
    // 3️⃣ إضافة هوية المستخدم (user?.id) داخل الـ queryKey
    queryKey: ["groups", user?.id, params], 
    queryFn: () => getGroups(params),
    enabled: !!user, // لا تقم بجلب البيانات إلا إذا كان هناك مستخدم مسجل دخول بالفعل
  });
}

export function useGroup(id: number | null) {
  const { user } = useAuth(); // جلب المستخدم لحماية الكاش

  return useQuery<Group, Error>({
    // إضافة user?.id هنا أيضاً لحماية تفاصيل المجموعة الواحدة
    queryKey: ["group", user?.id, id], 
    queryFn: () => {
      if (id === null) throw new Error("No group ID provided");
      return fetchGroup(id);
    },
    enabled: id !== null && !!user, 
  });
}

export function useGroupUsers(groupId: number | null) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["group", user?.id, groupId, "users"], // حماية كاش مستخدمي المجموعة
    queryFn: () => fetchGroupUsers(groupId as number),
    enabled: !!groupId && !!user,
  });
}

export function useGroupResources(groupId: number | null) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["group", user?.id, groupId, "resources"], // حماية كاش موارد المجموعة
    queryFn: () => fetchGroupResources(groupId as number),
    enabled: !!groupId && !!user,
  });
}

// -------------------- Mutation Hooks --------------------
// عمليات الـ Mutation لا تحتاج لتغيير الـ QueryKey الخاص بها، 
// ولكن يجب تعديل الـ invalidateQueries لكي تستهدف الكاش الصحيح للمستخدم الحالي.

export function useCreateGroup() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (payload: GroupCreate) => createGroup(payload),
    onSuccess: () => {
      // نبلغ React Query بإلغاء كاش المجموعات الخاص بهذا المستخدم وتحديثه
      qc.invalidateQueries({ queryKey: ["groups", user?.id] });
    },
  });
}

export function useUpdateGroup() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: GroupUpdate }) => updateGroup(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["groups", user?.id] });
    },
  });
}

export function useDeleteGroup() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (id: number) => deleteGroup(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["groups", user?.id] });
    },
  });
}