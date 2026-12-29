<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import type { Group } from '@/api/groups';
import PersonDot from '@/components/shared/PersonDot.vue';
import { AppCard } from '@/components/ui';
import { useMoney } from '@/composables/useMoney';

type Props = { group: Group; balances: ReadonlyMap<string, number> };

const { group, balances } = defineProps<Props>();

const { t } = useI18n();
const money = useMoney();
const me = computed(() => group.people.find(({ isMe }) => isMe));
const mine = computed(() => balances.get(me.value?.id ?? '') ?? 0);
const rows = computed(() => {
  const widest = Math.max(1, ...[...balances.values()].map(Math.abs));
  return group.people.map((person, index) => {
    const amount = balances.get(person.id) ?? 0;
    return { ...person, index, amount, width: `${(Math.abs(amount) / widest) * 50}%` };
  });
});
</script>

<template>
  <AppCard class="flex flex-col gap-5">
    <div>
      <h2 class="text-sm text-fg-muted">
        {{ t(mine > 0 ? 'balance.owed' : mine < 0 ? 'balance.owe' : 'balance.even') }}
      </h2>
      <p class="text-4xl font-bold tabular-nums" :class="mine < 0 ? 'text-danger' : 'text-accent'">
        {{ money(Math.abs(mine), group.currency) }}
      </p>
    </div>
    <!-- Both ways from the middle: what the group owes someone, and what they owe it. -->
    <ul class="flex flex-col gap-3">
      <li v-for="{ id, name, index, amount, width } in rows" :key="id" class="flex items-center gap-3">
        <PersonDot :name="name" :index="index" />
        <div class="min-w-0 grow">
          <p class="flex justify-between gap-2 text-sm">
            <bdi class="truncate font-medium text-fg">{{ name }}</bdi>
            <span class="tabular-nums" :class="amount < 0 ? 'text-danger' : amount ? 'text-accent' : 'text-fg-muted'">
              <span class="sr-only">{{ t(amount < 0 ? 'balance.owes' : 'balance.isOwed') }}</span>
              <bdi>{{ amount > 0 ? '+' : amount < 0 ? '−' : '' }}{{ money(Math.abs(amount), group.currency) }}</bdi>
            </span>
          </p>
          <div aria-hidden="true" class="relative mt-1.5 h-1.5 rounded-full bg-surface-sunken">
            <span class="absolute inset-y-[-3px] start-1/2 w-px bg-border-strong" />
            <span
              class="absolute inset-y-0 rounded-full balance-bar"
              :class="amount < 0 ? 'end-1/2 bg-danger' : 'start-1/2 bg-accent'"
              :style="{ width }"
            />
          </div>
        </div>
      </li>
    </ul>
  </AppCard>
</template>
