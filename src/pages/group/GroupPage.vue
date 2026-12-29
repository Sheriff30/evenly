<script setup lang="ts">
import { ArrowLeft, Trash2 } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import { type Expense, groupsApi } from '@/api/groups';
import PageHeader from '@/components/shared/PageHeader.vue';
import { AppAlert, AppButton, AppConfirm, AppEmpty, AppSkeleton } from '@/components/ui';
import { useGroup, useGroupChange } from '@/composables/useGroups';
import { useMoney } from '@/composables/useMoney';
import { useToast } from '@/composables/useToast';
import { balancesOf } from '@/lib/balances';

import BalancePanel from './BalancePanel.vue';
import ExpenseDialog from './ExpenseDialog.vue';
import ExpenseList from './ExpenseList.vue';
import PeoplePanel from './PeoplePanel.vue';
import SettlePanel from './SettlePanel.vue';

const { t } = useI18n();
const { toast } = useToast();
const money = useMoney();
const route = useRoute();
const router = useRouter();
const { group, isError, refetch } = useGroup(() => String(route.params.id));

const balances = computed(() => (group.value ? balancesOf(group.value) : new Map<string, number>()));
const total = computed(() => group.value?.expenses.reduce((sum, { amount }) => sum + amount, 0) ?? 0);

const isEditing = ref(false);
const edited = ref<Expense>();
const handleEdit = (expense?: Expense) => {
  edited.value = expense;
  isEditing.value = true;
};

const isLeaving = ref(false);
const { mutateAsync: remove, isPending: isRemoving } = useGroupChange(groupsApi.remove);
const handleRemove = async () => {
  if (!group.value) return;
  try {
    await remove(group.value.id);
    await router.push({ name: 'groups' });
  } catch {
    toast(t('common.failed'), 'danger');
  }
  isLeaving.value = false;
};
</script>

<template>
  <div class="flex flex-col gap-8">
    <RouterLink
      :to="{ name: 'groups' }"
      class="flex items-center gap-1.5 self-start rounded-sm text-sm text-fg-muted focus-ring hover:text-fg"
    >
      <ArrowLeft aria-hidden="true" class="size-4 rtl:-scale-x-100" />
      {{ t('nav.groups') }}
    </RouterLink>

    <AppAlert v-if="isError" tone="danger">
      {{ t('groups.failed') }}
      <button type="button" class="cursor-pointer rounded-sm font-medium underline focus-ring" @click="refetch()">
        {{ t('common.retry') }}
      </button>
    </AppAlert>
    <div v-else-if="group === undefined" class="flex flex-col gap-4">
      <AppSkeleton class="h-10 w-64" />
      <AppSkeleton class="h-80" />
    </div>
    <AppEmpty v-else-if="group === null" :title="t('group.goneTitle')" :description="t('group.goneText')" />

    <template v-else>
      <PageHeader :title="group.name" :description="t('groups.spent', { amount: money(total, group.currency) })">
        <div class="flex gap-2">
          <AppButton
            v-if="group.isMine"
            variant="ghost"
            size="icon"
            :aria-label="t('group.remove.open')"
            @click="isLeaving = true"
          >
            <Trash2 aria-hidden="true" />
          </AppButton>
          <AppButton @click="handleEdit()">{{ t('expense.add') }}</AppButton>
        </div>
      </PageHeader>

      <div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ExpenseList :group="group" class="max-lg:order-last" @edit="handleEdit" />
        <div class="flex flex-col gap-6">
          <BalancePanel :group="group" :balances="balances" />
          <SettlePanel :group="group" :balances="balances" />
          <PeoplePanel :group="group" />
        </div>
      </div>

      <ExpenseDialog v-model:open="isEditing" :group="group" :expense="edited" />
      <AppConfirm
        v-model:open="isLeaving"
        :title="t('group.remove.title', { name: group.name })"
        :description="t('group.remove.text')"
        :confirm-label="t('group.remove.confirm')"
        :is-loading="isRemoving"
        @confirm="handleRemove"
      />
    </template>
  </div>
</template>
