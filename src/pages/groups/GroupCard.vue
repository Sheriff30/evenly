<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';

import type { Group } from '@/api/groups';
import PersonDot from '@/components/shared/PersonDot.vue';
import { useMoney } from '@/composables/useMoney';
import { balancesOf } from '@/lib/balances';

type Props = { group: Group };

const { group } = defineProps<Props>();

const { t } = useI18n();
const money = useMoney();
const mine = computed(() => balancesOf(group).get(group.people.find(({ isMe }) => isMe)?.id ?? '') ?? 0);
const total = computed(() => group.expenses.reduce((sum, { amount }) => sum + amount, 0));
</script>

<template>
  <RouterLink
    :to="{ name: 'group', params: { id: group.id } }"
    class="group flex h-full flex-col gap-5 rounded-t-lg bg-surface p-6 pb-9 focus-ring transition-transform receipt hover:-translate-y-1"
  >
    <h2 class="text-lg font-bold break-words text-fg">
      <bdi>{{ group.name }}</bdi>
    </h2>
    <p class="flex flex-col">
      <span class="text-sm text-fg-muted">
        {{ t(mine > 0 ? 'balance.owed' : mine < 0 ? 'balance.owe' : 'balance.even') }}
      </span>
      <span class="text-2xl font-bold tabular-nums" :class="mine < 0 ? 'text-danger' : 'text-accent'">
        {{ money(Math.abs(mine), group.currency) }}
      </span>
    </p>
    <div class="mt-auto flex items-center justify-between gap-3 border-t border-dashed border-border pt-4">
      <span class="flex -space-x-2" :aria-label="t('groups.people', group.people.length)" role="img">
        <PersonDot
          v-for="(person, index) in group.people.slice(0, 5)"
          :key="person.id"
          :name="person.name"
          :index="index"
          class="ring-2 ring-surface"
        />
      </span>
      <span class="text-sm text-fg-muted tabular-nums">{{
        t('groups.spent', { amount: money(total, group.currency) })
      }}</span>
    </div>
  </RouterLink>
</template>
