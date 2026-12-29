<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';

import { groupsApi } from '@/api/groups';
import { AppAlert, AppButton, AppCard, AppField, AppInput, AppSpinner } from '@/components/ui';
import { useGroupChange } from '@/composables/useGroups';
import { useTitle } from '@/composables/useTitle';
import { useSessionStore } from '@/stores/session';

const NEW = 'new';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const session = useSessionStore();
const code = String(route.params.code);
const chosen = ref(NEW);
const name = ref(session.user?.name ?? '');
useTitle(() => t('join.title'));

const {
  data: invite,
  isPending,
  isError,
} = useQuery({ queryKey: ['invite', code], queryFn: () => groupsApi.peek(code) });
const { mutate: join, isPending: isJoining, isError: hasFailed } = useGroupChange(groupsApi.join);
const open = (id: string) => void router.replace({ name: 'group', params: { id } });
const handleJoin = () => {
  const isNew = chosen.value === NEW;
  if (isNew && !name.value.trim()) return;
  join({ code, person: isNew ? null : chosen.value, name: name.value.trim() }, { onSuccess: open });
};
</script>

<template>
  <main class="flex min-h-dvh items-center justify-center p-4">
    <AppSpinner v-if="isPending" class="size-6 text-accent" />
    <AppAlert v-else-if="isError" tone="danger">{{ t('common.failed') }}</AppAlert>
    <AppCard v-else class="flex w-full max-w-sm flex-col gap-5 rounded-b-none border-0 p-8 pb-12 receipt">
      <template v-if="invite">
        <h1 class="text-xl font-bold text-fg">
          <i18n-t keypath="join.to" scope="global">
            <template #name>
              <bdi>{{ invite.name }}</bdi>
            </template>
          </i18n-t>
        </h1>
        <AppButton v-if="invite.isMember" size="lg" @click="open(invite.id)">{{ t('join.open') }}</AppButton>
        <form v-else class="flex flex-col gap-4" @submit.prevent="handleJoin">
          <AppAlert v-if="hasFailed" tone="danger">{{ t('join.failed') }}</AppAlert>
          <fieldset class="flex flex-col gap-2">
            <legend class="mb-2 text-sm font-medium text-fg">{{ t('join.who') }}</legend>
            <label
              v-for="person in [...invite.free, { id: NEW, name: t('join.new') }]"
              :key="person.id"
              class="flex h-10 cursor-pointer items-center gap-3 rounded-md border border-border px-3 text-fg has-checked:border-accent has-checked:bg-accent-subtle has-focus-visible:outline-2 has-focus-visible:outline-ring"
            >
              <input v-model="chosen" type="radio" name="who" :value="person.id" class="accent-accent" />
              <bdi>{{ person.name }}</bdi>
            </label>
          </fieldset>
          <AppField v-if="chosen === NEW" v-slot="control" is-required :label="t('auth.name')">
            <AppInput v-model="name" v-bind="control" required maxlength="40" autocomplete="name" />
          </AppField>
          <AppButton type="submit" size="lg" :is-loading="isJoining">{{ t('join.submit') }}</AppButton>
        </form>
      </template>
      <template v-else>
        <h1 class="text-xl font-bold text-fg">{{ t('join.goneTitle') }}</h1>
        <p class="text-fg-muted">{{ t('join.goneText') }}</p>
      </template>
    </AppCard>
  </main>
</template>
