<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import PersonDot from '@/components/shared/PersonDot.vue';
import { useMoney } from '@/composables/useMoney';
import { divide } from '@/lib/money';

const STEP_MS = 1500;
const LINES = [
  { item: 'taxi', amount: 1840, among: [0, 1, 2] },
  { item: 'dinner', amount: 7650, among: [0, 1, 2] },
  { item: 'tickets', amount: 4200, among: [0, 2] },
  { item: 'cake', amount: 1290, among: [1, 2] },
] as const;
const NAMES = ['Omar', 'Tomas', 'Kenji'] as const;

const { t } = useI18n();
const money = useMoney();
/** How many lines have been printed. The last step is a rest before it starts again. */
const printed = ref<number>(LINES.length);
const totals = computed(() =>
  NAMES.map((_, person) =>
    LINES.slice(0, printed.value).reduce((sum, { amount, among }) => {
      const place = (among as readonly number[]).indexOf(person);
      return (
        sum +
        (divide(
          amount,
          among.map(() => 1),
        )[place] ?? 0)
      );
    }, 0),
  ),
);

let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  printed.value = 0;
  let step = 0;
  timer = setInterval(() => {
    step = (step + 1) % (LINES.length + 3);
    printed.value = Math.min(step, LINES.length);
  }, STEP_MS);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <div aria-hidden="true" class="relative mx-auto w-full max-w-md select-none">
    <div class="absolute inset-x-[-1.5rem] top-0 h-6 rounded-full bg-accent" />
    <div class="absolute inset-x-0 top-2.5 h-1 rounded-full bg-fg/40" />
    <div class="relative overflow-hidden pt-3">
      <div class="flex min-h-[24rem] flex-col gap-4 bg-surface px-6 pt-6 pb-10 receipt">
        <p class="border-b border-dashed border-border pb-3 text-md font-bold text-fg">
          {{ t('landing.receipt.title') }}
        </p>
        <TransitionGroup tag="ul" name="print" class="flex flex-col gap-3">
          <li v-for="{ item, amount, among } in LINES.slice(0, printed)" :key="item" class="flex items-center gap-3">
            <span class="grow text-fg">{{ t(`landing.receipt.${item}`) }}</span>
            <span class="flex -space-x-2">
              <PersonDot
                v-for="person in among"
                :key="person"
                :name="NAMES[person] ?? ''"
                :index="person"
                class="size-6! ring-2 ring-surface"
              />
            </span>
            <span class="w-16 text-end font-bold text-fg tabular-nums">{{ money(amount, 'EUR') }}</span>
          </li>
        </TransitionGroup>
        <ul class="mt-auto grid grid-cols-3 gap-2 border-t border-dashed border-border pt-4">
          <li v-for="(name, person) in NAMES" :key="name" class="flex flex-col items-center gap-1.5">
            <PersonDot :name="name" :index="person" />
            <span class="text-lg font-bold text-fg tabular-nums">{{ money(totals[person] ?? 0, 'EUR') }}</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
