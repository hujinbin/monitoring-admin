<template>
  <svg
    class="sparkline"
    :style="{ height: `${height}px` }"
    :viewBox="`0 0 100 ${height}`"
    preserveAspectRatio="none"
    role="img"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" :stop-color="color" stop-opacity="0.3" />
        <stop offset="100%" :stop-color="color" stop-opacity="0" />
      </linearGradient>
    </defs>
    <path
      v-if="areaPath"
      :d="areaPath"
      :fill="`url(#${gradientId})`"
    />
    <path
      v-if="linePath"
      :d="linePath"
      fill="none"
      :stroke="color"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      vector-effect="non-scaling-stroke"
    />
  </svg>
</template>

<script lang="ts" setup>
import { computed, getCurrentInstance } from 'vue';

interface Props {
    values: number[];
    color?: string;
    height?: number;
}

const props = withDefaults(defineProps<Props>(), {
    color: '#2563eb',
    height: 44,
});

const gradientId = `sparkline-gradient-${getCurrentInstance()?.uid ?? 0}`;

const smoothPath = (points: [number, number][]) => {
    if (points.length < 2) {
        return '';
    }
    let path = `M ${points[0][0]} ${points[0][1]}`;
    for (let i = 0; i < points.length - 1; i += 1) {
        const previous = points[i - 1] || points[i];
        const current = points[i];
        const next = points[i + 1];
        const afterNext = points[i + 2] || next;
        const control1x = current[0] + (next[0] - previous[0]) / 6;
        const control1y = current[1] + (next[1] - previous[1]) / 6;
        const control2x = next[0] - (afterNext[0] - current[0]) / 6;
        const control2y = next[1] - (afterNext[1] - current[1]) / 6;
        path += ` C ${control1x} ${control1y}, ${control2x} ${control2y}, ${next[0]} ${next[1]}`;
    }
    return path;
};

const points = computed<[number, number][]>(() => {
    const values = props.values;
    if (!values.length) {
        return [];
    }
    const max = Math.max(...values);
    const min = Math.min(...values);
    const range = max - min || 1;
    const padding = 5;
    const usableHeight = props.height - padding * 2;
    return values.map((value, index) => {
        const x = values.length === 1 ? 50 : (index / (values.length - 1)) * 100;
        const y = padding + (1 - (value - min) / range) * usableHeight;
        return [x, y] as [number, number];
    });
});

const linePath = computed(() => smoothPath(points.value));

const areaPath = computed(() => {
    if (!linePath.value) {
        return '';
    }
    return `${linePath.value} L 100 ${props.height} L 0 ${props.height} Z`;
});
</script>

<style lang="less" scoped>
.sparkline {
    display: block;
    width: 100%;
    overflow: visible;
}
</style>
