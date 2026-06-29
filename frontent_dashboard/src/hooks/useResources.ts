import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { fetchResources, fetchResource } from "@/lib/api/resource";
import { Resource, PaginatedResponse, ListResourcesParams } from "@/lib/api/types";

// ---------------- Hook: list resources ----------------
export function useResources(
  params: { skip?: number; limit?: number },
  options?: UseQueryOptions<Resource[], Error>
) {
  return useQuery<Resource[], Error>({
  queryKey: ["resources", params],
  queryFn: () => fetchResources(params),
  placeholderData: (prev) => prev, // في v5 تغيرت keepPreviousData
  staleTime: 5000,
  retry: 2,
  ...options,
});
}

// ---------------- Hook: single resource ----------------
export function useResource(
  id: number,
  options?: UseQueryOptions<Resource, Error>
) {
  return useQuery({
    queryKey: ["resource", id],
    queryFn: () => fetchResource(id),
    enabled: id > 0,
    placeholderData: options?.placeholderData,
    staleTime: 5000,
    retry: 2,
    ...options,
  } as UseQueryOptions<Resource, Error>);
}
