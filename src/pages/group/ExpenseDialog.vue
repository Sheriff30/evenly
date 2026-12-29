<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';

import { CATEGORIES, type Expense, type Group, groupsApi } from '@/api/groups';
import CategoryIcon from '@/components/shared/CategoryIcon.vue';
import { AppAlert, AppButton, AppDialog, AppField, AppInput, AppSelect } from '@/components/ui';
import { useGroupChange } from '@/composables/useGroups';
import { useToast } from '@/composables/useToast';
import { useZodForm } from '@/composables/useZodForm';
import { parseMoney, typedMoney } from '@/lib/money';

import SplitEditor from './SplitEditor.vue';

type Props = { group: Group; expense?: Expense };

const { group, expense } = defineProps<Props>();
const isOpen = defineModel<boolean>('open', { default: false });

const { t } = useI18n();
const { toast } = useToast();
const hasFailed = ref(false);
/** What each person used up; null while it doesn't add up. */
const shares = ref<Record<string, number> | null>({});
const { mutateAsync: save } = useGroupChange(groupsApi.saveExpense);

const today = () => new Date().toLocaleDateString('en-CA');
const { values, errors, isSubmitting, submit, reset } = useZodForm({
  schema: () =>
    z.object({
      title: z.string().trim().min(1, t('expense.noTitle')).max(80),
      amount: z.string().refine((text) => (parseMoney(text, group.currency) ?? 0) > 0, t('expense.noAmount')),
      category: z.enum(CATEGORIES),
      paidBy: z.string(),
      spentOn: z.iso.date(t('expense.noDate')),
    }),
  initial: { title: '', amount: '', category: 'food', paidBy: '', spentOn: today() },
  onSubmit: async (entered) => {
    if (!shares.value) return;
    hasFailed.value = false;
    const amount = parseMoney(entered.amount, group.currency) ?? 0;
    try {
      await save({ group: group.id, expense: { ...entered, id: expense?.id ?? null, amount, shares: shares.value } });
      isOpen.value = false;
      toast(t('expense.saved'));
    } catch {
      hasFailed.value = true;
    }
  },
});
const amount = computed(() => parseMoney(values.amount, group.currency) ?? 0);
const people = computed(() => group.people.map(({ id: value, name: label }) => ({ value, label })));

// It opens with the expense being changed, or empty with the person as the one who paid.
watch(isOpen, (opened) => {
  if (!opened) return;
  reset();
  hasFailed.value = false;
  Object.assign(
    values,
    expense
      ? { ...expense, amount: typedMoney(expense.amount, group.currency) }
      : { paidBy: group.people.find(({ isMe }) => isMe)?.id, spentOn: today() },
  );
});
</script>

<template>
  <AppDialog v-model:open="isOpen" :title="t(expense ? 'expense.edit' : 'expense.add')">
    <form novalidate class="flex flex-col gap-4" @submit="submit">
      <AppAlert v-if="hasFailed" tone="danger">{{ t('common.failed') }}</AppAlert>
      <AppField v-slot="control" is-required :label="t('expense.what')" :error="errors.title">
        <AppInput v-model="values.title" v-bind="control" maxlength="80" autocomplete="off" />
      </AppField>
      <div class="grid grid-cols-2 gap-4">
        <AppField
          v-slot="control"
          is-required
          :label="t('expense.amount', { currency: group.currency })"
          :error="errors.amount"
        >
          <AppInput
            v-model="values.amount"
            v-bind="control"
            inputmode="decimal"
            autocomplete="off"
            dir="ltr"
            class="font-bold"
          />
        </AppField>
        <AppField v-slot="control" is-required :label="t('expense.when')" :error="errors.spentOn">
          <AppInput v-model="values.spentOn" v-bind="control" type="date" />
        </AppField>
      </div>
      <fieldset>
        <legend class="mb-1.5 text-sm font-medium text-fg">{{ t('expense.category') }}</legend>
        <div class="grid grid-cols-3 gap-2">
          <label
            v-for="category in CATEGORIES"
            :key="category"
            class="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md border border-border text-sm text-fg-muted has-checked:border-accent has-checked:bg-accent-subtle has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input v-model="values.category" type="radio" name="category" :value="category" class="sr-only" />
            <CategoryIcon :category="category" />
            {{ t(`expense.categories.${category}`) }}
          </label>
        </div>
      </fieldset>
      <AppField v-slot="{ id }" :label="t('expense.payer')">
        <AppSelect :id="id" v-model="values.paidBy" :options="people" />
      </AppField>
      <SplitEditor
        :key="`${isOpen}${expense?.id}`"
        v-model="shares"
        :people="group.people"
        :amount="amount"
        :currency="group.currency"
        :initial="expense?.shares"
      />
      <AppButton type="submit" size="lg" :is-loading="isSubmitting" :is-disabled="!shares">
        {{ t('expense.save') }}
      </AppButton>
    </form>
  </AppDialog>
</template>
