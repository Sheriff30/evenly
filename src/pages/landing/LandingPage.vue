<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';

import AppLogo from '@/components/shared/AppLogo.vue';
import LanguageToggle from '@/components/shared/LanguageToggle.vue';
import MadeBy from '@/components/shared/MadeBy.vue';
import ThemeToggle from '@/components/shared/ThemeToggle.vue';
import { AppButton } from '@/components/ui';
import { useTitle } from '@/composables/useTitle';

import SplittingReceipt from './SplittingReceipt.vue';
import TangleOfDebts from './TangleOfDebts.vue';

const { t } = useI18n();
useTitle(() => t('landing.title'));
</script>

<template>
  <div class="overflow-x-clip">
    <header class="mx-auto flex max-w-6xl items-center justify-between gap-2 px-5 py-4">
      <AppLogo />
      <div class="flex items-center gap-1">
        <LanguageToggle />
        <ThemeToggle />
        <AppButton as-child variant="ghost" class="max-sm:hidden">
          <RouterLink :to="{ name: 'login' }">{{ t('auth.login.title') }}</RouterLink>
        </AppButton>
      </div>
    </header>
    <main>
      <section
        class="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-14 px-5 py-12 lg:grid-cols-[1fr_26rem] lg:py-20"
      >
        <div class="flex flex-col items-start gap-6">
          <h1
            class="text-5xl font-extrabold tracking-tight text-balance text-fg sm:text-7xl rtl:leading-tight rtl:tracking-normal"
          >
            {{ t('landing.title') }}
          </h1>
          <p class="max-w-lg text-lg text-pretty text-fg-muted">{{ t('landing.text') }}</p>
          <div class="flex flex-wrap gap-3">
            <AppButton as-child size="lg" class="h-12 px-6 text-md">
              <RouterLink :to="{ name: 'demo' }">{{ t('landing.try') }}</RouterLink>
            </AppButton>
            <AppButton as-child size="lg" variant="outline" class="h-12 px-6 text-md">
              <RouterLink :to="{ name: 'sign-up' }">{{ t('auth.signUp.title') }}</RouterLink>
            </AppButton>
          </div>
          <p class="text-sm text-fg-muted">{{ t('landing.note') }}</p>
        </div>
        <SplittingReceipt />
      </section>

      <section class="bg-accent text-accent-fg">
        <div class="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2 lg:py-24">
          <div class="flex flex-col gap-4">
            <h2 class="text-4xl font-extrabold tracking-tight text-balance rtl:tracking-normal">
              {{ t('landing.tangle.title') }}
            </h2>
            <p class="max-w-md text-lg text-pretty">{{ t('landing.tangle.text') }}</p>
          </div>
          <TangleOfDebts />
        </div>
      </section>

      <section class="mx-auto max-w-6xl px-5 py-16 lg:py-24">
        <h2 class="max-w-xl text-4xl font-extrabold tracking-tight text-balance text-fg rtl:tracking-normal">
          {{ t('landing.ways.title') }}
        </h2>
        <dl class="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
          <div v-for="way in ['equally', 'parts', 'exactly']" :key="way" class="border-t-2 border-fg pt-4">
            <dt class="text-lg font-bold text-fg">{{ t(`landing.ways.${way}.title`) }}</dt>
            <dd class="mt-1 text-md text-pretty text-fg-muted">{{ t(`landing.ways.${way}.text`) }}</dd>
          </div>
        </dl>
      </section>

      <section class="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 pb-20">
        <h2 class="text-3xl font-extrabold tracking-tight text-balance text-fg rtl:tracking-normal">
          {{ t('landing.end') }}
        </h2>
        <AppButton as-child size="lg" class="h-12 px-6 text-md">
          <RouterLink :to="{ name: 'demo' }">{{ t('landing.try') }}</RouterLink>
        </AppButton>
      </section>
    </main>
    <MadeBy />
  </div>
</template>
