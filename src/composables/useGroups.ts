import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { computed, type MaybeRefOrGetter, toValue } from 'vue';

import { groupsApi } from '@/api/groups';
import { useSessionStore } from '@/stores/session';

const KEY = ['groups'] as const;

export function useGroups() {
  const session = useSessionStore();
  return useQuery({ queryKey: KEY, queryFn: () => groupsApi.list(session.user?.id ?? '') });
}

/** One of them; undefined while they load, null when there is no such group for this person. */
export function useGroup(id: MaybeRefOrGetter<string>) {
  const { data, isError, refetch } = useGroups();
  const group = computed(() => data.value && (data.value.find((each) => each.id === toValue(id)) ?? null));
  return { group, isError, refetch };
}

/** A change to a group. It is done once the page shows it. */
export function useGroupChange<TInput, TResult>(change: (input: TInput) => Promise<TResult>) {
  const queryClient: QueryClient = useQueryClient();
  return useMutation({ mutationFn: change, onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }) });
}
