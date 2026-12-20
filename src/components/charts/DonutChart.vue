<template>
  <div class="donut-chart">
    <div class="donut-chart__figure">
      <svg
        viewBox="0 0 140 140"
        role="img"
        aria-label="错误类型占比环形图"
      >
        <circle
          cx="70"
          cy="70"
          :r="RADIUS"
          fill="none"
          stroke="#eef2f7"
          stroke-width="18"
        />
        <circle
          v-for="segment in segments"
          :key="segment.label"
          cx="70"
          cy="70"
          :r="RADIUS"
          fill="none"
          :stroke="segment.color"
          :stroke-width="activeIndex === segment.index ? 22 : 18"
          :stroke-dasharray="segment.dasharray"
          :stroke-dashoffset="segment.dashoffset"
          class="donut-chart__segment"
          :class="{
            'is-active': activeIndex === segment.index,
            'is-dimmed': activeIndex >= 0 && activeIndex !== segment.index,
          }"
          transform="rotate(-90 70 70)"
          @mouseenter="activeIndex = segment.index"
          @mouseleave="activeIndex = -1"
        />
        <text
          x="70"
          y="66"
          text-anchor="middle"
          class="donut-chart__value"
        >
          {{ centerValue }}
        </text>
        <text
          x="70"
          y="84"
          text-anchor="middle"
          class="donut-chart__label"
        >
          {{ centerLabel }}
        </text>
      </svg>
    </div>

    <ul class="donut-chart__legend">
      <li
        v-for="segment in segments"
        :key="segment.label"
        class="donut-chart__legend-item"
        :class="{ 'is-active': activeIndex === segment.index }"
        @mouseenter="activeIndex = segment.index"
        @mouseleave="activeIndex = -1"
      >
        <span
          class="donut-chart__dot"
          :style="{ background: segment.color }"
        />
        <span class="donut-chart__name">{{ segment.label }}</span>
        <span class="donut-chart__percent">{{ segment.percent.toFixed(1) }}%</span>
        <strong class="donut-chart__count">{{ segment.value }}</strong>
      </li>
    </ul>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';

interface DonutItem {
    label: string;
    value: number;
    color: string;
}

interface Props {
    items: DonutItem[];
    totalLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
    totalLabel: '总计',
});

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const activeIndex = ref(-1);

const totalValue = computed(() => props.items.reduce((sum, item) => sum + item.value, 0));

const segments = computed(() => {
    const total = totalValue.value || 1;
    let offset = 0;
    return props.items.map((item, index) => {
        const length = (item.value / total) * CIRCUMFERENCE;
        const segment = {
            ...item,
            index,
            percent: (item.value / total) * 100,
            dasharray: `${length} ${CIRCUMFERENCE - length}`,
            dashoffset: -offset,
        };
        offset += length;
        return segment;
    });
});

const centerValue = computed(() => {
    const activeSegment = segments.value[activeIndex.value];
    if (activeSegment) {
        return activeSegment.percent.toFixed(1) + '%';
    }
    return totalValue.value.toLocaleString('zh-CN');
});

const centerLabel = computed(() => {
    const activeItem = props.items[activeIndex.value];
    if (activeItem) {
        return activeItem.label;
    }
    return props.totalLabel;
});
</script>

<style lang="less" scoped>
.donut-chart {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 20px;
}

.donut-chart__figure {
    flex: 0 0 auto;
    width: 160px;
    height: 160px;

    svg {
        display: block;
        width: 100%;
        height: 100%;
    }
}

.donut-chart__segment {
    cursor: pointer;
    pointer-events: stroke;
    transition: stroke-width 0.25s ease, opacity 0.25s ease;

    &.is-dimmed {
        opacity: 0.35;
    }
}

.donut-chart__value {
    fill: #0f172a;
    font-size: 18px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
}

.donut-chart__label {
    fill: #94a3b8;
    font-size: 10px;
}

.donut-chart__legend {
    display: grid;
    flex: 1 1 180px;
    gap: 10px;
    min-width: 180px;
    margin: 0;
    padding: 0;
    list-style: none;
}

.donut-chart__legend-item {
    display: grid;
    grid-template-columns: 8px minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 10px;
    color: #475569;
    font-size: 12px;
    transition: background-color 0.2s ease;

    &.is-active,
    &:hover {
        background: #f1f5f9;
    }
}

.donut-chart__dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
}

.donut-chart__name {
    overflow: hidden;
    color: #334155;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.donut-chart__percent {
    color: #64748b;
    font-variant-numeric: tabular-nums;
}

.donut-chart__count {
    min-width: 34px;
    color: #0f172a;
    text-align: right;
    font-variant-numeric: tabular-nums;
}
</style>
