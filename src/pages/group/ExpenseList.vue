<script setup lang="ts">
import { HandCoins, Pencil, ReceiptText, Trash2 } from '@lucide/vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { type Expense, type Group, groupsApi, type Payment } from '@/api/groups';
import CategoryIcon from '@/components/shared/CategoryIcon.vue';
import { AppButton, AppEmpty } from '@/components/ui';
import { useGroupChange } from '@/composables/useGroups';
import { useMoney } from '@/composables/useMoney';
import { useToast } from '@/composables/useToast';

type Props = { group: Group };

const { group } = defineProps<Props>();
const emit = defineEmits<{ edit: [expense?: Expense] }>();

const { t, d } = useI18n();
const { toast } = useToast();
const money = useMoney();
const nameOf = (id: string) => group.people.find((person) => person.id === id)?.name ?? '';
const me = computed(() => group.people.find(({ isMe }) => isMe)?.id ?? '');

/** Expenses and payments together, by day, the latest first. */
const days = computed(() => {
  const found = new Map<string, { expenses: Expense[]; payments: Payment[] }>();
  const dayOf = (day: string) => {
    const known = found.get(day) ?? { expenses: [], payments: [] };
    found.set(day, known);
    return known;
  };
  for (const expense of group.expenses) dayOf(expense.spentOn).expenses.push(expense);
  for (const payment of group.payments) dayOf(payment.paidOn).payments.push(payment);
  return [...found].sort(([a], [b]) => b.localeCompare(a)).map(([day, items]) => ({ day, ...items }));
});

const { mutateAsync: removeExpense } = useGroupChange(groupsApi.removeExpense);
const { mutateAsync: removePayment } = useGroupChange(groupsApi.removePayment);
const handleRemove = async (remove: Promise<void>) => {
  try {
    await remove;
    toast(t('expense.removed'));
  } catch {
    toast(t('common.failed'), 'danger');
  }
};
</script>

<template>
  <section class="rounded-t-lg bg-surface px-4 pt-6 pb-10 receipt sm:px-8">
    <h2 class="text-md font-bold text-fg">{{ t('expense.title') }}</h2>
    <AppEmpty
      v-if="days.length === 0"
      :icon="ReceiptText"
      :title="t('expense.emptyTitle')"
      :description="t('expense.emptyText')"
    >
      <AppButton @click="emit('edit')">{{ t('expense.add') }}</AppButton>
    </AppEmpty>
    <section v-for="{ day, expenses, payments } in days" :key="day" class="mt-6">
      <h3 class="border-b border-dashed border-border pb-2 text-sm text-fg-muted">
        {{ d(new Date(`${day}T12:00`), { weekday: 'long', day: 'numeric', month: 'long' }) }}
      </h3>
      <ul>
        <li
          v-for="expense in expenses"
          :key="expense.id"
          class="flex items-center gap-3 border-b border-border-subtle py-3"
        >
          <span class="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent-subtle text-accent">
            <CategoryIcon :category="expense.category" />
          </span>
          <div class="min-w-0 grow">
            <p class="truncate font-medium text-fg">
              <bdi>{{ expense.title }}</bdi>
            </p>
            <p class="truncate text-sm text-fg-muted">
              <i18n-t keypath="expense.paidBy" scope="global">
                <template #name>
                  <bdi>{{ nameOf(expense.paidBy) }}</bdi>
                </template>
              </i18n-t>
            </p>
          </div>
          <p class="text-end tabular-nums">
            <span class="block font-bold text-fg">{{ money(expense.amount, group.currency) }}</span>
            <span class="text-xs text-fg-muted">
              {{ t('expense.yours', { amount: money(expense.shares[me] ?? 0, group.currency) }) }}
            </span>
          </p>
          <div class="flex max-sm:flex-col">
            <AppButton
              variant="ghost"
              size="icon"
              :aria-label="t('expense.editOf', { title: expense.title })"
              @click="emit('edit', expense)"
            >
              <Pencil aria-hidden="true" />
            </AppButton>
            <AppButton
              variant="ghost"
              size="icon"
              :aria-label="t('expense.removeOf', { title: expense.title })"
              @click="handleRemove(removeExpense(expense.id))"
            >
              <Trash2 aria-hidden="true" />
            </AppButton>
          </div>
        </li>
        <li
          v-for="payment in payments"
          :key="payment.id"
          class="flex items-center gap-3 border-b border-border-subtle py-3"
        >
          <span class="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-sunken text-fg-muted">
            <HandCoins aria-hidden="true" class="size-4" />
          </span>
          <p class="min-w-0 grow text-sm text-fg">
            <i18n-t keypath="expense.payment" scope="global">
              <template #from>
                <bdi class="font-medium">{{ nameOf(payment.from) }}</bdi>
              </template>
              <template #to>
                <bdi class="font-medium">{{ nameOf(payment.to) }}</bdi>
              </template>
            </i18n-t>
          </p>
          <p class="font-bold text-fg tabular-nums">{{ money(payment.amount, group.currency) }}</p>
          <AppButton
            variant="ghost"
            size="icon"
            :aria-label="t('expense.removePayment', { from: nameOf(payment.from), to: nameOf(payment.to) })"
            @click="handleRemove(removePayment(payment.id))"
          >
            <Trash2 aria-hidden="true" />
          </AppButton>
        </li>
      </ul>
    </section>
  </section>
</template>
