<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

// Five people around a table, everyone owing everyone; then the two payments that settle it.
const PLACES = [
  [200, 46],
  [354, 158],
  [295, 339],
  [105, 339],
  [46, 158],
] as const;
const TANGLE = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 3],
  [1, 4],
  [2, 4],
  [2, 3],
  [4, 0],
] as const;
const SIMPLE = [
  [1, 0],
  [3, 0],
  [4, 2],
] as const;

const isSimple = ref(true);
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  isSimple.value = false;
  timer = setInterval(() => (isSimple.value = !isSimple.value), 2600);
});
onBeforeUnmount(() => clearInterval(timer));

const line = ([from, to]: readonly [number, number]) => {
  const [x1, y1] = PLACES[from] ?? [0, 0];
  const [x2, y2] = PLACES[to] ?? [0, 0];
  const length = Math.hypot(x2 - x1, y2 - y1);
  // It stops short of both people.
  const [dx, dy] = [((x2 - x1) / length) * 34, ((y2 - y1) / length) * 34];
  return `M${x1 + dx} ${y1 + dy}L${x2 - dx} ${y2 - dy}`;
};
</script>

<template>
  <svg aria-hidden="true" viewBox="0 0 400 390" class="mx-auto w-full max-w-md" fill="none" stroke="currentColor">
    <defs>
      <marker id="head" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="4" markerHeight="4" orient="auto">
        <path d="M0 0L8 4L0 8Z" fill="currentColor" stroke="none" />
      </marker>
    </defs>
    <path
      v-for="(pair, index) in TANGLE"
      :key="`t${index}`"
      :d="line(pair)"
      pathLength="1"
      stroke-width="2.5"
      class="debt opacity-60"
      :class="isSimple && 'is-gone'"
      :data-step="index"
    />
    <path
      v-for="(pair, index) in SIMPLE"
      :key="`s${index}`"
      :d="line(pair)"
      pathLength="1"
      stroke-width="6"
      :marker-end="isSimple ? 'url(#head)' : undefined"
      class="debt"
      :class="!isSimple && 'is-gone'"
    />
    <circle v-for="[x, y] in PLACES" :key="x + y" :cx="x" :cy="y" r="24" fill="currentColor" stroke="none" />
  </svg>
</template>
