<template>
  <div class="radial-gauge">
    <div class="radial-gauge__ring">
      <svg
        viewBox="0 0 120 120"
        role="img"
        :aria-label="`${label} ${displayValue}`"
      >
        <circle
          cx="60"
          cy="60"
          :r="RADIUS"
          fill="none"
          stroke="#eef2f7"
          stroke-width="10"
        />
        <circle
          cx="60"
          cy="60"
          :r="RADIUS"
          fill="none"
          :stroke="color"
          stroke-width="10"
          stroke-linecap="round"
          :stroke-dasharray="CIRCUMFERENCE"
          :stroke-dashoffset="dashOffset"
          transform="rotate(-90 60 60)"
          class="radial-gauge__progress"
        />
        <text
          x="60"
          y="66"
          text-anchor="middle"
          class="radial-gauge__value"
        >
          {{ displayValue }}
        </text>
      </svg>
    </div>
    <div class="radial-gauge__label">
      {{ label }}
    </div>
    <div
      v-if="hint"
      class="radial-gauge__hint"
    >
      {{ hint }}
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';

interface Props {
    value: number;
    label: string;
    hint?: string;
    color?: string;
    suffix?: string;
}

const props = withDefaults(defineProps<Props>(), {
    hint: '',
    color: '#2563eb',
    suffix: '%',
});

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const clampedValue = computed(() => Math.min(100, Math.max(0, props.value)));

const dashOffset = computed(() => CIRCUMFERENCE * (1 - clampedValue.value / 100));

const displayValue = computed(() => {
    const value = Number.isInteger(props.value) ? props.value : props.value.toFixed(1);
    return `${value}${props.suffix}`;
});
</script>

<style lang="less" scoped>
.radial-gauge {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    text-align: center;
}

.radial-gauge__ring {
    width: 88px;
    height: 88px;

    svg {
        display: block;
        width: 100%;
        height: 100%;
    }
}

.radial-gauge__progress {
    transition: stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1);
}

.radial-gauge__value {
    fill: #0f172a;
    font-size: 23px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
}

.radial-gauge__label {
    color: #334155;
    font-size: 12px;
    font-weight: 600;
}

.radial-gauge__hint {
    color: #94a3b8;
    font-size: 11px;
}
</style>
