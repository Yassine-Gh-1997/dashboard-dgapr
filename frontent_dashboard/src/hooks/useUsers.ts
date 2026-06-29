"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  fetchUsers,
  fetchUser,
  createUser,
  updateUser,
  deleteUser,
  changePassword,
  assignGroups,
  ListUsersParams,
} from "@/lib/api/users"
import { UserCreate, UserUpdate, ChangePasswordRequest ,PaginatedResponse,User } from "@/lib/api/types"

// -------------------- Query Hooks --------------------
export function useUsers(params?: ListUsersParams) {
  const safeParams: ListUsersParams = {
    skip: params?.skip ?? 0,
    limit: params?.limit ?? 20,
    search: params?.search ?? "",
    sort_by: params?.sort_by ?? "id",
    sort_order: params?.sort_order ?? "asc",
  };

  return useQuery<PaginatedResponse<User>, Error>({
    queryKey: ["users", safeParams],
    queryFn: () => fetchUsers(safeParams),
    staleTime: 30_000,
    placeholderData: (prevData) => prevData, // يعوض keepPreviousData
  });
}
export function useUser(userId: number | null) {
  return useQuery({
    queryKey: ["user", userId],
    queryFn: () => fetchUser(userId as number),
    enabled: !!userId,
  })
}

// -------------------- Mutation Hooks --------------------
export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: UserCreate) => createUser(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  })
}

export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UserUpdate }) =>
      updateUser(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  })
}

export function useDeleteUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteUser(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  })
}

export function useChangePassword() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, data }: { userId: number; data: ChangePasswordRequest }) =>
      changePassword(userId, data),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["user", variables.userId] })
    },
  })
}

export function useAssignGroups() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, groupIds }: { userId: number; groupIds: number[] }) =>
      assignGroups(userId, groupIds),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["user", variables.userId] })
    },
  })
}
