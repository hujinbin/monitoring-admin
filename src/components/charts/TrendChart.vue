<template>
  <div class="trend-chart">
    <div class="trend-chart__legend">
      <button
        type="button"
        class="legend-item"
        :class="{ 'is-off': !visiblePrimary }"
        @click="visiblePrimary = !visiblePrimary"
      >
        <span
          class="legend-item__dot"
          :style="{ background: primary.color }"
        />
        <span>{{ primary.name }}</span>
      </button>
      <button
        v-if="secondary"
        type="button"
        class="legend-item"
        :class="{ 'is-off': !visibleSecondary }"
        @click="visibleSecondary = !visibleSecondary"
      >
        <span
          class="legend-item__dot"
          :style="{ background: secondary.color }"
        />
        <span>{{ secondary.name }}</span>
      </button>
    </div>

    <div class="trend-chart__body">
      <svg
        ref="svgRef"
        class="trend-chart__svg"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        role="img"
        aria-label="监控指标趋势图"
        @mousemove="handleMove"
        @mouseleave="handleLeave"
      >
        <defs>
          <linearGradient
            :id="primaryGradientId"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              :stop-color="primary.color"
              stop-opacity="0.26"
            />
            <stop
              offset="100%"
              :stop-color="primary.color"
              stop-opacity="0"
            />
          </linearGradient>
        </defs>

        <g class="grid">
          <template
            v-for="tick in gridTicks"
            :key="tick.y"
          >
            <line
              :x1="PAD.left"
              :x2="WIDTH - PAD.right"
              :y1="tick.y"
              :y2="tick.y"
              class="grid__line"
            />
            <text
              :x="PAD.left - 10"
              :y="tick.y + 4"
              text-anchor="end"
              class="axis-label"
            >
              {{ tick.primaryLabel }}
            </text>
            <text
              v-if="secondary"
              :x="WIDTH - PAD.right + 10"
              :y="tick.y + 4"
              text-anchor="start"
              class="axis-label is-secondary"
            >
              {{ tick.secondaryLabel }}
            </text>
          </template>
        </g>

        <g class="x-axis">
          <text
            v-for="tick in xTicks"
            :key="tick.index"
            :x="tick.x"
            :y="HEIGHT - 8"
            text-anchor="middle"
            class="axis-label"
          >
            {{ tick.label }}
          </text>
        </g>

        <path
          v-if="visiblePrimary"
          :d="primaryAreaPath"
          :fill="`url(#${primaryGradientId})`"
        />
        <path
          v-if="visiblePrimary"
          :d="primaryLinePath"
          fill="none"
          :stroke="primary.color"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          v-if="secondary && visibleSecondary"
          :d="secondaryLinePath"
          fill="none"
          :stroke="secondary.color"
          stroke-width="2.5"
          stroke-dasharray="6 6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <g
          v-if="hoverIndex >= 0"
          class="hover-layer"
        >
          <line
            :x1="xAt(hoverIndex)"
            :x2="xAt(hoverIndex)"
            :y1="PAD.top"
            :y2="PAD.top + plotHeight"
            class="hover-layer__line"
          />
          <circle
            v-if="visiblePrimary"
            :cx="xAt(hoverIndex)"
            :cy="yFor(primary.values[hoverIndex], primaryMax)"
            r="5.5"
            fill="#fff"
            :stroke="primary.color"
            stroke-width="3"
          />
          <circle
            v-if="secondary && visibleSecondary"
            :cx="xAt(hoverIndex)"
            :cy="yFor(secondary.values[hoverIndex], secondaryMax)"
            r="5.5"
            fill="#fff"
            :stroke="secondary.color"
            stroke-width="3"
          />
        </g>
      </svg>

      <div
        v-if="hoverIndex >= 0"
        class="chart-tooltip"
        :style="tooltipStyle"
      >
        <div class="chart-tooltip__title">
          {{ labels[hoverIndex] }}
        </div>
        <div class="chart-tooltip__row">
          <span
            class="chart-tooltip__dot"
            :style="{ background: primary.color }"
          />
          <span class="chart-tooltip__name">{{ primary.name }}</span>
          <strong>{{ formatPrimary(primary.values[hoverIndex]) }}</strong>
        </div>
        <div
          v-if="secondary"
          class="chart-tooltip__row"
        >
          <span
            class="chart-tooltip__dot"
            :style="{ background: secondary.color }"
          />
          <span class="chart-tooltip__name">{{ secondary.name }}</span>
          <strong>{{ formatSecondary(secondary.values[hoverIndex]) }}</strong>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, getCurrentInstance, ref, watch } from 'vue';

interface ChartSeries {
    name: string;
    values: number[];
    color: string;
    unit?: string;
}

interface Props {
    labels: string[];
    primary: ChartSeries;
    secondary?: ChartSeries;
}

const props = defineProps<Props>();

const WIDTH = 720;
const HEIGHT = 280;
const PAD = { top: 20, right: 46, bottom: 30, left: 52 };
const plotWidth = WIDTH - PAD.left - PAD.right;
const plotHeight = HEIGHT - PAD.top - PAD.bottom;

const svgRef = ref<SVGSVGElement | null>(null);
const visiblePrimary = ref(true);
const visibleSecondary = ref(true);
const hoverIndex = ref(-1);
const primaryGradientId = `trend-gradient-${getCurrentInstance()?.uid ?? 0}`;

const pointCount = computed(() => {
    const lengths = [props.labels.length, props.primary.values.length];
    if (props.secondary) {
        lengths.push(props.secondary.values.length);
    }
    return Math.max(...lengths, 1);
});

const niceMax = (value: number) => {
    if (value <= 0) {
        return 10;
    }
    const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
    const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    const step = steps.find(item => value <= item * magnitude);
    return (step || 10) * magnitude;
};

const primaryMax = computed(() => niceMax(Math.max(...props.primary.values, 0)));
const secondaryMax = computed(() => {
    if (!props.secondary) {
        return 0;
    }
    return niceMax(Math.max(...props.secondary.values, 0));
});

const xAt = (index: number) => {
    if (pointCount.value <= 1) {
        return PAD.left + plotWidth / 2;
    }
    return PAD.left + (index / (pointCount.value - 1)) * plotWidth;
};

const yFor = (value: number, max: number) => {
    if (max <= 0) {
        return PAD.top + plotHeight;
    }
    return PAD.top + (1 - value / max) * plotHeight;
};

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

const toPoints = (values: number[], max: number): [number, number][] =>
    values.map((value, index) => [xAt(index), yFor(value, max)] as [number, number]);

const primaryLinePath = computed(() => smoothPath(toPoints(props.primary.values, primaryMax.value)));
const primaryAreaPath = computed(() => {
    if (!primaryLinePath.value || !props.primary.values.length) {
        return '';
    }
    const lastX = xAt(props.primary.values.length - 1);
    const firstX = xAt(0);
    const bottom = PAD.top + plotHeight;
    return `${primaryLinePath.value} L ${lastX} ${bottom} L ${firstX} ${bottom} Z`;
});
const secondaryLinePath = computed(() => {
    if (!props.secondary) {
        return '';
    }
    return smoothPath(toPoints(props.secondary.values, secondaryMax.value));
});

const formatCompact = (value: number, max: number) => {
    if (max >= 10000) {
        const decimals = max >= 100000 ? 0 : 1;
        return `${(value / 10000).toFixed(decimals)}万`;
    }
    return `${Math.round(value)}`;
};

const gridTicks = computed(() => {
    const ticks: { y: number; primaryLabel: string; secondaryLabel: string }[] = [];
    for (let i = 0; i <= 4; i += 1) {
        const ratio = i / 4;
        ticks.push({
            y: PAD.top + ratio * plotHeight,
            primaryLabel: formatCompact(primaryMax.value * (1 - ratio), primaryMax.value),
            secondaryLabel: `${(secondaryMax.value * (1 - ratio)).toFixed(1)}${props.secondary?.unit || ''}`,
        });
    }
    return ticks;
});

const xTicks = computed(() => {
    const count = props.labels.length;
    if (!count) {
        return [];
    }
    const step = count <= 8 ? 1 : Math.ceil(count / 7);
    const ticks: { index: number; label: string; x: number }[] = [];
    for (let i = 0; i < count; i += step) {
        ticks.push({ index: i, label: props.labels[i], x: xAt(i) });
    }
    const lastIndex = count - 1;
    if (ticks[ticks.length - 1].index !== lastIndex) {
        ticks.push({ index: lastIndex, label: props.labels[lastIndex], x: xAt(lastIndex) });
    }
    return ticks;
});

const handleMove = (event: MouseEvent) => {
    const svg = svgRef.value;
    if (!svg || pointCount.value <= 0) {
        return;
    }
    const rect = svg.getBoundingClientRect();
    if (!rect.width) {
        return;
    }
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const ratio = (x - PAD.left) / plotWidth;
    hoverIndex.value = Math.min(pointCount.value - 1, Math.max(0, Math.round(ratio * (pointCount.value - 1))));
};

const handleLeave = () => {
    hoverIndex.value = -1;
};

watch(
    () => props.labels,
    () => {
        hoverIndex.value = -1;
    },
);

const formatPrimary = (value: number) => `${Number(value).toLocaleString('zh-CN')}${props.primary.unit || ''}`;
const formatSecondary = (value: number) => `${Number(value).toFixed(1)}${props.secondary?.unit || ''}`;

const tooltipStyle = computed(() => {
    if (hoverIndex.value < 0) {
        return {};
    }
    const leftPercent = (xAt(hoverIndex.value) / WIDTH) * 100;
    return {
        left: `${leftPercent}%`,
        transform: leftPercent > 68 ? 'translateX(calc(-100% - 16px))' : 'translateX(16px)',
    };
});
</script>

<style lang="less" scoped>
.trend-chart {
    width: 100%;
}

.trend-chart__legend {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 8px;
}

.legend-item {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border: 1px solid #e2e8f0;
    border-radius: 999px;
    background: #fff;
    color: #475569;
    font-size: 12px;
    cursor: pointer;
    transition: border-color 0.2s ease, opacity 0.2s ease;

    &:hover {
        border-color: #cbd5e1;
    }

    &.is-off {
        opacity: 0.45;
    }
}

.legend-item__dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
}

.trend-chart__body {
    position: relative;
}

.trend-chart__svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
}

.grid__line {
    stroke: #e8eef6;
    stroke-width: 1;
    stroke-dasharray: 4 6;
}

.axis-label {
    fill: #94a3b8;
    font-size: 11px;
}

.axis-label.is-secondary {
    fill: #fb7185;
}

.hover-layer__line {
    stroke: #94a3b8;
    stroke-width: 1;
    stroke-dasharray: 4 4;
}

.chart-tooltip {
    position: absolute;
    top: 10px;
    z-index: 2;
    min-width: 150px;
    padding: 10px 12px;
    border: 1px solid rgba(226, 232, 240, 0.9);
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.96);
    box-shadow: 0 12px 30px rgba(15, 23, 42, 0.12);
    pointer-events: none;
    backdrop-filter: blur(8px);
}

.chart-tooltip__title {
    margin-bottom: 6px;
    color: #0f172a;
    font-size: 12px;
    font-weight: 600;
}

.chart-tooltip__row {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #64748b;
    font-size: 12px;
    line-height: 1.8;

    strong {
        margin-left: auto;
        color: #0f172a;
        font-variant-numeric: tabular-nums;
    }
}

.chart-tooltip__dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
}

.chart-tooltip__name {
    color: #64748b;
}
</style>
