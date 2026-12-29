<script setup lang="ts">
import { Check, Link, UserPlus, X } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import { type Group, groupsApi, InvolvedError, type Person } from '@/api/groups';
import { AppButton, AppCard, AppInput } from '@/components/ui';
import { useGroupChange } from '@/composables/useGroups';
import { useToast } from '@/composables/useToast';

type Props = { group: Group };

const { group } = defineProps<Props>();

const { t } = useI18n();
const { toast } = useToast();
const name = ref('');
const link = computed(() => `${window.location.origin}/join/${group.code}`);
const wasCopied = ref(false);

const { mutateAsync: add, isPending } = useGroupChange(groupsApi.addPerson);
const { mutateAsync: remove } = useGroupChange(groupsApi.removePerson);

const handleAdd = async () => {
  const typed = name.value.trim();
  if (!typed) return;
  try {
    await add({ group: group.id, name: typed });
    name.value = '';
  } catch {
    toast(t('common.failed'), 'danger');
  }
};
const handleRemove = async (person: Person) => {
  try {
    await remove(person.id);
  } catch (error) {
    toast(t(error instanceof InvolvedError ? 'people.involved' : 'common.failed', { name: person.name }), 'danger');
  }
};
const handleCopy = async () => {
  await navigator.clipboard.writeText(link.value);
  wasCopied.value = true;
  setTimeout(() => (wasCopied.value = false), 2000);
};
</script>

<template>
  <AppCard class="flex flex-col gap-4">
    <h2 class="text-md font-bold text-fg">{{ t('people.title') }}</h2>
    <ul class="flex flex-wrap gap-2">
      <li
        v-for="person in group.people"
        :key="person.id"
        class="flex h-8 items-center gap-1 rounded-full bg-surface-sunken px-3 text-sm text-fg"
      >
        <bdi>{{ person.name }}</bdi>
        <span v-if="person.isMe" class="text-fg-muted">({{ t('people.me') }})</span>
        <button
          v-if="!person.hasAccount"
          type="button"
          class="relative -me-1.5 cursor-pointer rounded-full p-1 text-fg-muted focus-ring hover:text-danger"
          :aria-label="t('people.remove', { name: person.name })"
          @click="handleRemove(person)"
        >
          <X aria-hidden="true" class="size-3.5" />
        </button>
      </li>
    </ul>
    <form class="flex gap-2" @submit.prevent="handleAdd">
      <AppInput v-model="name" maxlength="40" :aria-label="t('people.name')" :placeholder="t('people.name')" />
      <AppButton type="submit" variant="outline" size="icon" :is-loading="isPending" :aria-label="t('people.add')">
        <UserPlus v-if="!isPending" aria-hidden="true" />
      </AppButton>
    </form>
    <div class="flex flex-col gap-2 border-t border-dashed border-border pt-4">
      <p class="text-sm text-fg-muted">{{ t('people.invite') }}</p>
      <AppButton variant="outline" @click="handleCopy">
        <component :is="wasCopied ? Check : Link" aria-hidden="true" />
        <span aria-live="polite">{{ t(wasCopied ? 'people.copied' : 'people.copy') }}</span>
      </AppButton>
    </div>
  </AppCard>
</template>
