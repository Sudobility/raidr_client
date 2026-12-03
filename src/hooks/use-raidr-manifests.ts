/**
 * Hooks for the API catalog. Reads are public; mutations take the shared
 * API key as `token` and invalidate the list and the affected detail key.
 */
import {
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
  type UseQueryResult,
} from "@tanstack/react-query";
import type {
  BaseResponse,
  NetworkClient,
  PaginatedResponse,
} from "@sudobility/types";
import type {
  ApiManifestRecord,
  ApiManifestSummary,
  ApiManifestUpsertRequest,
  ListQueryParams,
} from "@sudobility/raidr_types";
import { queryKeys } from "./query-keys";
import { STALE_TIMES } from "./query-config";
import { useRaidrClient } from "./use-raidr-client";

/** Caller-overridable `useQuery` options; key and fetcher are fixed. */
type QueryOpts<T> = Omit<UseQueryOptions<T>, "queryKey" | "queryFn">;

/** One page of the API catalog; each filter combination caches separately. */
export const useRaidrManifests = (
  networkClient: NetworkClient,
  baseUrl: string,
  params?: ListQueryParams,
  options?: QueryOpts<PaginatedResponse<ApiManifestSummary>>,
): UseQueryResult<PaginatedResponse<ApiManifestSummary>> => {
  const client = useRaidrClient(networkClient, baseUrl);
  return useQuery({
    queryKey: queryKeys.raidr.apiManifests(params ?? {}),
    queryFn: () => client.getManifests(params),
    staleTime: STALE_TIMES.CATALOG,
    ...options,
  });
};

/**
 * One API manifest by API host. Disabled while `apiHost` is empty; `enabled` is set
 * after the options spread so a caller cannot force a request for `""`.
 * A missing API manifest rejects with a 404 `NetworkError`; raidr_lib turns that into
 * `notFound` and passes `retry: false`.
 */
/**
 * Public summary of one API manifest (title, description, version, tool count). Works
 * signed out; the app shows it next to the sign-in prompt.
 */
export const useRaidrManifestSummary = (
  networkClient: NetworkClient,
  baseUrl: string,
  apiHost: string,
  options?: QueryOpts<BaseResponse<ApiManifestSummary>>,
): UseQueryResult<BaseResponse<ApiManifestSummary>> => {
  const client = useRaidrClient(networkClient, baseUrl);
  return useQuery({
    queryKey: queryKeys.raidr.manifestSummary(apiHost),
    queryFn: () => client.getManifestSummary(apiHost),
    staleTime: STALE_TIMES.DETAIL,
    ...options,
    enabled: apiHost.length > 0 && (options?.enabled ?? true),
  });
};

/**
 * One API manifest with its full manifest. Requires auth: pass `enabled: false` while
 * signed out, or the query fails with a 401 NetworkError.
 */
export const useRaidrManifest = (
  networkClient: NetworkClient,
  baseUrl: string,
  apiHost: string,
  options?: QueryOpts<BaseResponse<ApiManifestRecord>>,
): UseQueryResult<BaseResponse<ApiManifestRecord>> => {
  const client = useRaidrClient(networkClient, baseUrl);
  return useQuery({
    queryKey: queryKeys.raidr.manifest(apiHost),
    queryFn: () => client.getManifest(apiHost),
    staleTime: STALE_TIMES.DETAIL,
    ...options,
    enabled: apiHost.length > 0 && (options?.enabled ?? true),
  });
};

/** Create or replace an API manifest with the write key passed as `token`. */
export const useRaidrUpsertMcp = (
  networkClient: NetworkClient,
  baseUrl: string,
): UseMutationResult<
  BaseResponse<ApiManifestRecord>,
  Error,
  { token: string; apiHost: string; data: ApiManifestUpsertRequest }
> => {
  const client = useRaidrClient(networkClient, baseUrl);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ token, apiHost, data }) =>
      client.upsertMcp(token, apiHost, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.raidr.apiManifests(),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.raidr.manifest(variables.apiHost),
      });
    },
  });
};

/**
 * Delete an API manifest with the write key passed as `token`. The detail entry is
 * removed rather than invalidated, since refetching it could only 404.
 */
export const useRaidrDeleteMcp = (
  networkClient: NetworkClient,
  baseUrl: string,
): UseMutationResult<
  BaseResponse<ApiManifestRecord>,
  Error,
  { token: string; apiHost: string }
> => {
  const client = useRaidrClient(networkClient, baseUrl);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ token, apiHost }) => client.deleteMcp(token, apiHost),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.raidr.apiManifests(),
      });
      queryClient.removeQueries({
        queryKey: queryKeys.raidr.manifest(variables.apiHost),
      });
    },
  });
};
