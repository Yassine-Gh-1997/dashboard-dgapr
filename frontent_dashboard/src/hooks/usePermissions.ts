import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listPermissions,
  createPermission,
  updatePermission,
  deletePermission,getPermissionGroups,
} from "../lib/api/permissions";
import { GroupRead, PermissionCreate, PermissionUpdate, PaginatedPermissions } from "../lib/api/types";

interface UsePermissionsParams {
  skip?: number;
  limit?: number;
  search?: string;
  method?: string;
  superuser_only?: boolean;
}

export function usePermissions(params?: UsePermissionsParams) {
  const queryClient = useQueryClient();

  // ---------------- Query ----------------
  const query = useQuery<PaginatedPermissions>({
    queryKey: ["permissions", params],
    queryFn: () => listPermissions(params),
  });

  // ---------------- Create ----------------
  const create = useMutation({
    mutationFn: (data: PermissionCreate) => createPermission(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["permissions"] }),
  });

  // ---------------- Update ----------------
  const update = useMutation({
    mutationFn: ({ id, data }: { id: number; data: PermissionUpdate }) => updatePermission(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["permissions"] }),
  });

  // ---------------- Delete ----------------
  const remove = useMutation({

  mutationFn: deletePermission,

  onSuccess: (data) => {

    queryClient.setQueryData(["permissions"], (oldData: any) => ({
      ...oldData,
      data: oldData.data.filter((p: any) => p.id !== data.id),
    }));
  },

});


  return { ...query, create, update, remove };
}
export function usePermissionGroups(permissionId: number) {
  return useQuery<GroupRead[], Error>({
    queryKey: ["permissionGroups", permissionId],
    queryFn: () => getPermissionGroups(permissionId),
    enabled: !!permissionId, // فقط إذا تم تمرير ID صالح
  });
}
