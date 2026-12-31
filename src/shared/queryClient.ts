// The app's one TanStack Query client (plan 2, Step 5), in place of the one
// Umi's react-query plugin made (src/.umi/plugin-reactQuery/runtime.tsx: a
// `new QueryClient()` with no settings of its own, given to the whole app).
// src/base/app.tsx's rootContainer gives it to every page; upstream's pages
// use it through useQuery and useMutation, and the logged-in person is one of
// its queries (src/shared/auth/currentUser.ts).
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient();
