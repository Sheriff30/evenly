<script setup lang="ts">
import { ArrowRight, PartyPopper } from '@lucide/vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { type Group, groupsApi } from '@/api/groups';
import { AppButton, AppCard } from '@/components/ui';
import { useGroupChange } from '@/composables/useGroups';
import { useMoney } from '@/composables/useMoney';
import { useToast } from '@/composables/useToast';
import { settle, type Transfer } from '@/lib/balances';

type Props = { group: Group; balances: ReadonlyMap<string, number> };

const { group, balances } = defineProps<Props>();

const { t } = useI18n();
const { toast } = useToast();
const money = useMoney();
const transfers = computed(() => settle(balances));
const nameOf = (id: string) => group.people.find((person) => person.id === id)?.name ?? '';

const { mutateAsync: pay, isPending, variables } = useGroupChange(groupsApi.pay);
const handlePay = async (transfer: Transfer) => {
  try {
    await pay({ group: group.id, ...transfer });
    toast(t('settle.done', { from: nameOf(transfer.from), to: nameOf(transfer.to) }));
  } catch {
    toast(t('common.failed'), 'danger');
  }
};
</script>

<template>
  <AppCard class="flex flex-col gap-4">
    <div>
      <h2 class="text-md font-bold text-fg">{{ t('settle.title') }}</h2>
      <p class="text-sm text-fg-muted">{{ t('settle.payments', transfers.length) }}</p>
    </div>
    <ul v-if="transfers.length" class="flex flex-col gap-3">
      <li
        v-for="transfer in transfers"
        :key="transfer.from + transfer.to"
        class="flex items-center gap-3 border-t border-dashed border-border pt-3"
      >
        <p class="min-w-0 grow text-sm">
          <span class="flex items-center gap-1.5 font-medium text-fg">
            <bdi class="truncate">{{ nameOf(transfer.from) }}</bdi>
            <ArrowRight
              class="size-3.5 shrink-0 text-fg-muted rtl:-scale-x-100"
              role="img"
              :aria-label="t('settle.pays')"
            />
            <bdi class="truncate">{{ nameOf(transfer.to) }}</bdi>
          </span>
          <span class="text-fg-muted tabular-nums">{{ money(transfer.amount, group.currency) }}</span>
        </p>
        <AppButton
          variant="outline"
          size="sm"
          :is-disabled="isPending"
          :is-loading="isPending && variables?.from === transfer.from && variables?.to === transfer.to"
          :aria-label="t('settle.payOf', { from: nameOf(transfer.from), to: nameOf(transfer.to) })"
          @click="handlePay(transfer)"
        >
          {{ t('settle.pay') }}
        </AppButton>
      </li>
    </ul>
    <p v-else class="flex items-center gap-2 text-sm font-medium text-accent">
      <PartyPopper aria-hidden="true" class="size-4" />
      {{ t('settle.none') }}
    </p>
  </AppCard>
</template>
