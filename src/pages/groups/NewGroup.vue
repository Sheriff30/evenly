<script setup lang="ts">
import { Plus } from '@lucide/vue';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { z } from 'zod';

import { groupsApi } from '@/api/groups';
import { AppAlert, AppButton, AppDialog, AppField, AppInput, AppSelect, AppTextarea } from '@/components/ui';
import { useGroupChange } from '@/composables/useGroups';
import { useLanguage } from '@/composables/useLanguage';
import { useZodForm } from '@/composables/useZodForm';
import { CURRENCIES } from '@/lib/money';
import { useSessionStore } from '@/stores/session';

const { t } = useI18n();
const { language } = useLanguage();
const router = useRouter();
const session = useSessionStore();
const isOpen = ref(false);
const hasFailed = ref(false);
const { mutateAsync: create } = useGroupChange(groupsApi.create);

const currencies = () => {
  const names = new Intl.DisplayNames(language.value, { type: 'currency' });
  return CURRENCIES.map((value) => ({ value, label: `${value} · ${names.of(value)}` }));
};

const { values, errors, isSubmitting, submit, reset } = useZodForm({
  schema: () =>
    z.object({
      name: z.string().trim().min(1, t('groups.new.noName')).max(60),
      currency: z.string(),
      myName: z.string().trim().min(1, t('auth.noName')).max(40),
      others: z.string(),
    }),
  initial: { name: '', currency: 'USD', myName: session.user?.name ?? '', others: '' },
  onSubmit: async ({ others, ...group }) => {
    hasFailed.value = false;
    // One a line, or with commas of either language.
    const names = others
      .split(/[\n,،]/)
      .map((name) => name.trim().slice(0, 40))
      .filter(Boolean);
    try {
      const id = await create({ ...group, others: names });
      isOpen.value = false;
      await router.push({ name: 'group', params: { id } });
    } catch {
      hasFailed.value = true;
    }
  },
});

watch(isOpen, (opened) => opened && reset());
</script>

<template>
  <AppDialog v-model:open="isOpen" :title="t('groups.new.title')">
    <template #trigger>
      <AppButton>
        <Plus aria-hidden="true" />
        {{ t('groups.new.open') }}
      </AppButton>
    </template>
    <form novalidate class="flex flex-col gap-4" @submit="submit">
      <AppAlert v-if="hasFailed" tone="danger">{{ t('common.failed') }}</AppAlert>
      <AppField v-slot="control" is-required :label="t('groups.new.name')" :error="errors.name">
        <AppInput v-model="values.name" v-bind="control" maxlength="60" :placeholder="t('groups.new.example')" />
      </AppField>
      <AppField v-slot="{ id }" :label="t('groups.new.currency')">
        <AppSelect :id="id" v-model="values.currency" :options="currencies()" />
      </AppField>
      <AppField v-slot="control" is-required :label="t('groups.new.myName')" :error="errors.myName">
        <AppInput v-model="values.myName" v-bind="control" maxlength="40" autocomplete="name" />
      </AppField>
      <AppField v-slot="control" :label="t('groups.new.others')" :hint="t('groups.new.othersHint')">
        <AppTextarea v-model="values.others" v-bind="control" />
      </AppField>
      <AppButton type="submit" size="lg" :is-loading="isSubmitting">{{ t('groups.new.submit') }}</AppButton>
    </form>
  </AppDialog>
</template>
