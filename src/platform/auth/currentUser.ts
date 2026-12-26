// The logged-in person (plan 2, Step 5; Decision 5): a TanStack Query query,
// in place of the `currentUser` Umi kept in its `initialState`.
//
// As Umi did, it's fetched once (not again whenever another screen asks, or
// the window gains focus), without showing the request's own error message,
// since a 401 just means nobody is logged in; fetched again after logging
// in; and forgotten at logging out. In plans 4 to 6 the same query holds the
// backend's answer, and refetching and an expired session are handled here.
import {
  type QueryClient,
  queryOptions,
  useQuery,
} from '@tanstack/react-query';
import { currentUser as queryCurrentUser } from '@/services/ant-design-pro/api';

const currentUserQuery = queryOptions({
  queryKey: ['currentUser'],
  queryFn: async () => {
    const response = await queryCurrentUser({ skipErrorHandler: true });
    return response.data;
  },
  // A 401 is an answer, not a fault: nobody is logged in.
  retry: false,
  // Fetched once; refreshCurrentUser fetches again on purpose.
  staleTime: Number.POSITIVE_INFINITY,
  refetchOnWindowFocus: false,
});

// The logged-in person, or undefined when nobody is; `isPending` while it's
// first being found out. `enabled: false` asks without fetching.
export function useCurrentUser({ enabled = true }: { enabled?: boolean } = {}) {
  const { data, isPending } = useQuery({ ...currentUserQuery, enabled });
  return { currentUser: data, isPending: enabled && isPending };
}

// Fetches the person again, after logging in, and returns them.
export function refreshCurrentUser(queryClient: QueryClient) {
  return queryClient.fetchQuery({ ...currentUserQuery, staleTime: 0 });
}

// Forgets the person, at logging out.
export function forgetCurrentUser(queryClient: QueryClient) {
  queryClient.removeQueries({ queryKey: currentUserQuery.queryKey });
}
