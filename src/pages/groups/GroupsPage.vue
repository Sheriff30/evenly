<script setup lang="ts">
import { ReceiptText } from '@lucide/vue';
import { useI18n } from 'vue-i18n';

import PageHeader from '@/components/shared/PageHeader.vue';
import { AppAlert, AppEmpty, AppSkeleton } from '@/components/ui';
import { useGroups } from '@/composables/useGroups';

import GroupCard from './GroupCard.vue';
import NewGroup from './NewGroup.vue';

const { t } = useI18n();
const { data: groups, isError, refetch } = useGroups();
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader :title="t('nav.groups')" :description="t('groups.text')"><NewGroup /></PageHeader>
    <AppAlert v-if="isError" tone="danger">
      {{ t('groups.failed') }}
      <button type="button" class="cursor-pointer rounded-sm font-medium underline focus-ring" @click="refetch()">
        {{ t('common.retry') }}
      </button>
    </AppAlert>
    <ul v-else-if="!groups" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="card in 3" :key="card"><AppSkeleton class="h-56 rounded-lg" /></li>
    </ul>
    <AppEmpty
      v-else-if="groups.length === 0"
      :icon="ReceiptText"
      :title="t('groups.emptyTitle')"
      :description="t('groups.emptyText')"
    />
    <ul v-else class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="group in groups" :key="group.id"><GroupCard :group="group" /></li>
    </ul>
  </div>
</template>
