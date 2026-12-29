<script setup lang="ts">
import { CircleEllipsis, House, type LucideIcon, Plane, ShoppingBag, Ticket, Utensils } from '@lucide/vue';

import type { Category } from '@/api/groups';

type Props = { category: Category };

const { category } = defineProps<Props>();

const ICONS: Record<Category, LucideIcon> = {
  food: Utensils,
  home: House,
  travel: Plane,
  fun: Ticket,
  shopping: ShoppingBag,
  other: CircleEllipsis,
};
</script>

<template>
  <component :is="ICONS[category]" aria-hidden="true" class="size-4" />
</template>
