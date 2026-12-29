<script setup lang="ts">
type Props = { name: string; index: number };

const { name, index } = defineProps<Props>();

const COLOURS = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5', 'bg-chart-6'];
</script>

<template>
  <span
    aria-hidden="true"
    class="flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-surface uppercase"
    :class="COLOURS[index % COLOURS.length]"
  >
    {{ name.charAt(0) }}
  </span>
</template>
