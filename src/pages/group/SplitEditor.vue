<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import type { Person } from '@/api/groups';
import { AppCheckbox, AppInput } from '@/components/ui';
import { useMoney } from '@/composables/useMoney';
import { divide, parseMoney, typedMoney } from '@/lib/money';

type Props = { people: Person[]; amount: number; currency: string; initial?: Record<string, number> };

const { people, amount, currency, initial } = defineProps<Props>();
/** What each person uses up; null while it doesn't add up to the amount. */
const shares = defineModel<Record<string, number> | null>({ required: true });

const MODES = ['equally', 'parts', 'exactly'] as const;

const { t } = useI18n();
const money = useMoney();

/** Shares a cent apart are an even split that didn't divide. */
const wasEven = () => {
  const given = Object.values(initial ?? {});
  return Math.max(...given) - Math.min(...given) <= 1;
};
const mode = ref<(typeof MODES)[number]>(!initial || wasEven() ? 'equally' : 'exactly');
const rows = reactive(
  people.map(({ id, name }) => ({
    id,
    name,
    isIn: !initial || !!initial[id],
    parts: 1,
    exact: initial?.[id] ? typedMoney(initial[id], currency) : '',
  })),
);

const amounts = computed(() => {
  if (mode.value === 'exactly')
    return rows.map(({ exact }) => (exact.trim() ? (parseMoney(exact, currency) ?? NaN) : 0));
  return divide(
    amount,
    rows.map(({ isIn, parts }) => (mode.value === 'parts' ? parts : Number(isIn))),
  );
});
const left = computed(() => amount - amounts.value.reduce((sum, each) => sum + each, 0));

watch(
  [amounts, left],
  () => {
    shares.value =
      left.value === 0 ? Object.fromEntries(rows.map(({ id }, index) => [id, amounts.value[index] ?? 0])) : null;
  },
  { immediate: true },
);
</script>

<template>
  <fieldset class="flex flex-col gap-3 rounded-lg bg-surface-sunken p-4">
    <legend class="sr-only">{{ t('split.title') }}</legend>
    <div class="flex items-center justify-between gap-2">
      <span aria-hidden="true" class="text-sm font-medium text-fg">{{ t('split.title') }}</span>
      <div class="flex rounded-md border border-border bg-surface p-0.5">
        <label
          v-for="each in MODES"
          :key="each"
          class="flex h-7 cursor-pointer items-center rounded-sm px-2.5 text-xs font-medium text-fg-muted has-checked:bg-accent has-checked:text-accent-fg has-focus-visible:outline-2 has-focus-visible:outline-ring"
        >
          <input v-model="mode" type="radio" name="split" :value="each" class="sr-only" />
          {{ t(`split.${each}`) }}
        </label>
      </div>
    </div>
    <ul class="flex flex-col">
      <li v-for="(row, index) in rows" :key="row.id" class="flex h-10 items-center gap-3 text-sm">
        <label v-if="mode === 'equally'" class="flex grow cursor-pointer items-center gap-3">
          <AppCheckbox v-model="row.isIn" />
          <bdi class="text-fg">{{ row.name }}</bdi>
        </label>
        <bdi v-else class="grow truncate text-fg">{{ row.name }}</bdi>
        <input
          v-if="mode === 'parts'"
          v-model.number="row.parts"
          type="number"
          min="0"
          max="20"
          class="h-8 w-16 rounded-md border focus-ring-input border-border-strong bg-surface px-2 text-center text-fg"
          :aria-label="t('split.partsOf', { name: row.name })"
        />
        <AppInput
          v-if="mode === 'exactly'"
          v-model="row.exact"
          inputmode="decimal"
          dir="ltr"
          class="w-28 text-end"
          :aria-label="t('split.amountOf', { name: row.name })"
        />
        <span v-else class="w-24 text-end text-fg-muted tabular-nums">{{ money(amounts[index] ?? 0, currency) }}</span>
      </li>
    </ul>
    <p v-if="amount && left" role="status" class="text-sm text-danger">
      {{
        Number.isNaN(left)
          ? t('split.unread')
          : t(left > 0 ? 'split.left' : 'split.over', { amount: money(Math.abs(left), currency) })
      }}
    </p>
  </fieldset>
</template>
