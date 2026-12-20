<template>
  <div class="dashboard-page">
    <section class="hero-panel">
      <div class="hero-panel__glow hero-panel__glow--one" />
      <div class="hero-panel__glow hero-panel__glow--two" />

      <div class="hero-panel__content">
        <div class="eyebrow">
          Performance Monitoring · 实时观测台
        </div>
        <h1>监控总览</h1>
        <p>
          聚合页面报错、接口报错、慢接口与性能异常，当前数据源
          <span class="endpoint">{{ summary?.domain || '未选择域名' }}</span>
        </p>
        <div class="hero-toolbar">
          <span
            class="status-pill"
            :class="`is-${heroStatus.tone}`"
          >
            <span class="status-pill__dot" />
            {{ heroStatus.text }}
          </span>
          <label class="domain-picker">
            <span>监控域名</span>
            <select
              class="domain-select"
              :value="selectedDomainId"
              :disabled="!domains.length || loading"
              @change="handleDomainChange"
            >
              <option
                v-if="!domains.length"
                :value="null"
              >
                暂无域名
              </option>
              <option
                v-for="domain in domains"
                :key="domain.Id"
                :value="domain.Id"
              >
                {{ domain.Domain }}
              </option>
            </select>
          </label>
          <div
            class="range-switch"
            role="group"
            aria-label="时间范围"
          >
            <button
              v-for="option in rangeOptions"
              :key="option.value"
              type="button"
              class="range-switch__btn"
              :class="{ 'is-active': range === option.value }"
              :aria-pressed="range === option.value"
              @click="changeRange(option.value)"
            >
              {{ option.label }}
            </button>
          </div>
          <button
            type="button"
            class="refresh-btn"
            :disabled="loading"
            @click="refresh"
          >
            <Icon
              icon="ReloadOutlined"
              :class="{ 'is-spinning': loading }"
            />
            刷新
          </button>
        </div>
      </div>

      <div class="hero-health">
        <div
          class="hero-health__ring"
          :style="heroRingStyle"
        >
          <div class="hero-health__inner">
            <strong :title="`${formatNumber(todayTotal)} 条`">{{ heroTotalDisplay }}</strong>
            <span>今日上报</span>
          </div>
        </div>
        <div class="hero-health__meta">
          <span>区间峰值 <strong>{{ formatNumber(peakTotal) }}</strong> 条</span>
          <span>{{ domains.length }} 个监控域名</span>
        </div>
      </div>
    </section>

    <template v-if="summary">
      <section class="stats-grid">
        <article
          v-for="item in statsCards"
          :key="item.title"
          class="stats-card"
          :class="`is-${item.tone}`"
        >
          <div class="stats-card__top">
            <div class="stats-card__icon">
              <Icon :icon="item.icon" />
            </div>
            <span
              class="stats-card__delta"
              :class="item.positive ? 'is-positive' : 'is-negative'"
            >
              <Icon :icon="item.direction === 'up' ? 'ArrowUpOutlined' : 'ArrowDownOutlined'" />
              {{ item.delta }}
            </span>
          </div>
          <span class="stats-card__title">{{ item.title }}</span>
          <strong class="stats-card__value">{{ item.value }}</strong>
          <div class="stats-card__chart">
            <Sparkline
              :values="item.spark"
              :color="toneColors[item.tone]"
              :height="44"
            />
          </div>
          <span class="stats-card__hint">{{ item.hint }}</span>
        </article>
      </section>

      <section class="dashboard-main">
        <section class="panel-card trend-card">
          <header class="panel-head">
            <div>
              <h2>错误上报趋势</h2>
              <p>页面报错与接口报错上报数量随时间变化</p>
            </div>
            <span class="panel-chip">{{ range === '7d' ? '近 7 天' : '近 30 天' }}</span>
          </header>
          <TrendChart
            :labels="summary.dates"
            :primary="trendPrimary"
            :secondary="trendSecondary"
          />
        </section>

        <section class="panel-card error-card">
          <header class="panel-head">
            <div>
              <h2>错误类型分布</h2>
              <p>按错误来源聚合统计</p>
            </div>
            <span class="panel-chip">共 {{ formatNumber(errorTotal) }} 条</span>
          </header>
          <DonutChart
            v-if="errorDistribution.length"
            :items="errorDistribution"
            total-label="错误总数"
          />
          <div
            v-else
            class="chart-empty"
          >
            当前时间范围暂无错误数据
          </div>
        </section>
      </section>

      <section class="dashboard-secondary">
        <section class="panel-card gauge-card">
          <header class="panel-head">
            <div>
              <h2>上报类型占比</h2>
              <p>按当前时间范围统计</p>
            </div>
          </header>
          <div class="gauge-grid">
            <RadialGauge
              v-for="item in gauges"
              :key="item.label"
              :value="item.value"
              :label="item.label"
              :hint="item.hint"
              :color="item.color"
            />
          </div>
        </section>

        <section class="panel-card slow-card">
          <header class="panel-head">
            <div>
              <h2>慢接口 Top 5</h2>
              <p>按平均响应耗时排序</p>
            </div>
          </header>
          <ul
            v-if="slowInterfaces.length"
            class="slow-list"
          >
            <li
              v-for="(item, index) in slowInterfaces"
              :key="item.name"
              class="slow-item"
            >
              <div class="slow-item__head">
                <span class="slow-item__index">{{ index + 1 }}</span>
                <span
                  class="slow-item__method"
                  :class="`is-${item.method.toLowerCase()}`"
                >
                  {{ item.method }}
                </span>
                <span
                  class="slow-item__name"
                  :title="item.name"
                >{{ item.name }}</span>
                <span class="slow-item__duration">{{ item.duration }}ms</span>
              </div>
              <div class="slow-item__bar">
                <span
                  class="slow-item__fill"
                  :class="`is-${item.tone}`"
                  :style="{ width: `${Math.max(8, (item.duration / maxDuration) * 100)}%` }"
                />
              </div>
            </li>
          </ul>
          <div
            v-else
            class="chart-empty"
          >
            当前时间范围暂无慢接口数据
          </div>
        </section>

        <section class="panel-card service-card">
          <header class="panel-head">
            <div>
              <h2>告警通知配置</h2>
              <p>当前账号告警渠道状态</p>
            </div>
          </header>
          <ul class="service-list">
            <li
              v-for="item in alarmItems"
              :key="item.name"
              class="service-item"
            >
              <div class="service-item__main">
                <span class="service-item__icon">
                  <Icon :icon="item.icon" />
                </span>
                <div class="service-item__info">
                  <span class="service-item__name">{{ item.name }}</span>
                </div>
              </div>
              <span
                class="service-item__status"
                :class="`is-${item.tone}`"
                :title="item.value"
              >
                <span class="service-item__dot" />
                {{ item.value }}
              </span>
            </li>
          </ul>
        </section>
      </section>
    </template>

    <section
      v-else
      class="panel-card state-panel"
    >
      <template v-if="loading">
        <span class="state-panel__spinner" />
        <h3>正在加载监控数据...</h3>
        <p>正在聚合页面报错、接口报错、慢接口与性能数据</p>
      </template>
      <template v-else-if="errorMsg">
        <div class="state-panel__icon is-danger">
          <Icon icon="WarningOutlined" />
        </div>
        <h3>监控数据加载失败</h3>
        <p>{{ errorMsg }}</p>
        <button
          type="button"
          class="state-panel__btn"
          @click="loadInitialData"
        >
          <Icon icon="ReloadOutlined" />
          重新加载
        </button>
      </template>
      <template v-else>
        <div class="state-panel__icon">
          <Icon icon="GlobalOutlined" />
        </div>
        <h3>暂无监控数据</h3>
        <p>请先接入监控插件并上报数据，或确认当前账号下已添加监控域名</p>
        <button
          type="button"
          class="state-panel__btn"
          @click="loadInitialData"
        >
          <Icon icon="ReloadOutlined" />
          刷新
        </button>
      </template>
    </section>

    <section class="quick-actions">
      <header class="section-head">
        <h2>监控快捷入口</h2>
        <p>快速进入监控明细与告警配置</p>
      </header>
      <div class="quick-grid">
        <router-link
          v-for="entry in quickLinks"
          :key="entry.title"
          :to="{ name: entry.route }"
          class="quick-entry"
        >
          <div class="quick-entry__icon">
            <Icon :icon="entry.icon" />
          </div>
          <div class="quick-entry__body">
            <div class="quick-entry__title">{{ entry.title }}</div>
            <div class="quick-entry__desc">{{ entry.desc }}</div>
          </div>
          <Icon
            icon="ArrowRightOutlined"
            class="quick-entry__arrow"
          />
        </router-link>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import Sparkline from '@/components/charts/Sparkline.vue';
import TrendChart from '@/components/charts/TrendChart.vue';
import DonutChart from '@/components/charts/DonutChart.vue';
import RadialGauge from '@/components/charts/RadialGauge.vue';
import { getDomainList, DomainItem } from '@/services/domain';
import { getAlarmInfo, AlarmInfo } from '@/services/alarm';
import { getDashboardSummary, DashboardSummary, DashboardCounts } from '@/services/report';
import { clearAuth } from '@/utils/auth';

type RangeKey = '7d' | '30d';
type Tone = 'blue' | 'green' | 'orange' | 'red';
type StatusTone = 'healthy' | 'warning' | 'danger';

interface ChartSeries {
    name: string;
    values: number[];
    color: string;
    unit?: string;
}

interface StatsCard {
    title: string;
    value: string;
    delta: string;
    direction: 'up' | 'down';
    positive: boolean;
    icon: string;
    tone: Tone;
    hint: string;
    spark: number[];
}

interface GaugeItem {
    label: string;
    value: number;
    color: string;
    hint: string;
}

interface InterfaceItem {
    name: string;
    method: string;
    duration: number;
    tone: StatusTone;
}

interface ErrorSlice {
    label: string;
    value: number;
    color: string;
}

interface AlarmConfigItem {
    name: string;
    value: string;
    tone: 'healthy' | 'warning';
    icon: string;
}

interface QuickLinkItem {
    title: string;
    desc: string;
    icon: string;
    route: string;
}

const router = useRouter();
const range = ref<RangeKey>('7d');
const domains = ref<DomainItem[]>([]);
const selectedDomainId = ref<number | null>(null);
const summary = ref<DashboardSummary | null>(null);
const alarm = ref<AlarmInfo | null>(null);
const loading = ref(false);
const errorMsg = ref('');

const rangeOptions: { label: string; value: RangeKey }[] = [
    { label: '近 7 天', value: '7d' },
    { label: '近 30 天', value: '30d' },
];

const toneColors: Record<Tone, string> = {
    blue: '#2563eb',
    red: '#f43f5e',
    orange: '#f59e0b',
    green: '#10b981',
};

const ERROR_TYPE_LABELS: Record<string, string> = {
    jsError: 'JS 异常',
    javascript: 'JS 异常',
    PromiseError: 'Promise 异常',
    promiseError: 'Promise 异常',
    resourceError: '资源加载',
    resource: '资源加载',
    unknown: '其他错误',
};

const ERROR_COLORS = ['#f43f5e', '#fb923c', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b'];

const quickLinks: QuickLinkItem[] = [
    { title: '错误追踪', desc: '快速定位高频异常与堆栈聚合', icon: 'BugOutlined', route: 'error-list' },
    { title: '接口监控', desc: '查看接口耗时、成功率与波动趋势', icon: 'LineChartOutlined', route: 'interface-list' },
    { title: '告警中心', desc: '处理告警阈值、联系人和通知策略', icon: 'BellOutlined', route: 'alarm-setting' },
    { title: '域名健康', desc: '统一管理站点与子域名的可用性状态', icon: 'GlobalOutlined', route: 'domain-list' },
];

const zeroCounts = (): DashboardCounts => ({
    webError: 0,
    networkError: 0,
    networkStability: 0,
    webStability: 0,
});

const sumCounts = (counts: DashboardCounts) =>
    counts.webError + counts.networkError + counts.networkStability + counts.webStability;

const formatNumber = (value: number) => Number(value || 0).toLocaleString('zh-CN');

const redirectToLogin = () => {
    clearAuth();
    router.replace({ name: 'login' });
};

let summaryRequestId = 0;

const fetchSummary = async () => {
    const domainId = selectedDomainId.value;
    if (!domainId) {
        summary.value = null;
        loading.value = false;
        return;
    }
    const requestId = ++summaryRequestId;
    loading.value = true;
    errorMsg.value = '';
    const days = range.value === '30d' ? 30 : 7;
    const res = await getDashboardSummary(domainId, days);
    if (requestId !== summaryRequestId) {
        return;
    }
    loading.value = false;
    if (res.code === 401) {
        redirectToLogin();
        return;
    }
    if (res.code === 200 && res.data) {
        summary.value = res.data;
    } else {
        summary.value = null;
        errorMsg.value = res.msg || '加载监控数据失败';
    }
};

const loadAlarm = async () => {
    const res = await getAlarmInfo();
    if (res.code === 401) {
        redirectToLogin();
        return;
    }
    if (res.code === 200 && res.data) {
        alarm.value = res.data;
    }
};

const loadInitialData = async () => {
    loading.value = true;
    errorMsg.value = '';
    const [domainRes] = await Promise.all([getDomainList(), loadAlarm()]);
    if (domainRes.code === 401) {
        redirectToLogin();
        return;
    }
    if (domainRes.code !== 200 || !domainRes.data) {
        loading.value = false;
        errorMsg.value = domainRes.msg || '加载域名列表失败';
        return;
    }
    domains.value = domainRes.data.list || [];
    if (!domains.value.length) {
        selectedDomainId.value = null;
        summary.value = null;
        loading.value = false;
        return;
    }
    const savedId = Number(localStorage.getItem('monitoring_selected_domain') || 0);
    const initial = domains.value.find(item => item.Id === savedId) || domains.value[0];
    selectedDomainId.value = initial.Id;
    localStorage.setItem('monitoring_selected_domain', String(initial.Id));
    await fetchSummary();
};

const refresh = async () => {
    if (!selectedDomainId.value) {
        await loadInitialData();
        return;
    }
    await Promise.all([fetchSummary(), loadAlarm()]);
};

const handleDomainChange = (event: Event) => {
    const value = Number((event.target as HTMLSelectElement).value);
    if (!value || value === selectedDomainId.value) {
        return;
    }
    selectedDomainId.value = value;
    localStorage.setItem('monitoring_selected_domain', String(value));
    fetchSummary();
};

const changeRange = (value: RangeKey) => {
    if (range.value === value) {
        return;
    }
    range.value = value;
    fetchSummary();
};

const todayTotal = computed(() => {
    if (!summary.value) {
        return 0;
    }
    return sumCounts(summary.value.today);
});

const peakTotal = computed(() => {
    const data = summary.value;
    if (!data) {
        return 0;
    }
    return data.dates.reduce((max, _, index) => {
        const total =
            (data.webError[index] || 0) +
            (data.networkError[index] || 0) +
            (data.networkStability[index] || 0) +
            (data.webStability[index] || 0);
        return Math.max(max, total);
    }, 0);
});

const heroRingStyle = computed(() => {
    const percent = peakTotal.value > 0 ? Math.min(100, Math.round((todayTotal.value / peakTotal.value) * 100)) : 0;
    return { '--score': `${percent}%` } as Record<string, string>;
});

const heroTotalDisplay = computed(() => {
    if (todayTotal.value >= 100000) {
        return `${(todayTotal.value / 10000).toFixed(1)}万`;
    }
    return formatNumber(todayTotal.value);
});

const heroStatus = computed<{ text: string; tone: StatusTone | 'loading' }>(() => {
    if (loading.value && !summary.value) {
        return { text: '数据加载中', tone: 'loading' };
    }
    if (errorMsg.value) {
        return { text: '数据加载异常', tone: 'danger' };
    }
    if (!domains.value.length) {
        return { text: '暂无监控域名', tone: 'warning' };
    }
    return { text: '实时数据已同步', tone: 'healthy' };
});

const buildDelta = (today: number, yesterday: number) => {
    if (yesterday === 0 && today === 0) {
        return { delta: '持平', direction: 'up' as const, positive: true };
    }
    if (yesterday === 0) {
        return { delta: `+${formatNumber(today)}`, direction: 'up' as const, positive: false };
    }
    const diff = ((today - yesterday) / yesterday) * 100;
    return {
        delta: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`,
        direction: diff >= 0 ? 'up' as const : 'down' as const,
        positive: diff <= 0,
    };
};

const statsCards = computed<StatsCard[]>(() => {
    const data = summary.value;
    if (!data) {
        return [];
    }
    return [
        {
            title: '今日页面报错',
            value: formatNumber(data.today.webError),
            ...buildDelta(data.today.webError, data.yesterday.webError),
            icon: 'BugOutlined',
            tone: 'red',
            hint: `区间 ${formatNumber(data.rangeTotal.webError)} 条 · 累计 ${formatNumber(data.total.webError)} 条`,
            spark: data.webError,
        },
        {
            title: '今日接口报错',
            value: formatNumber(data.today.networkError),
            ...buildDelta(data.today.networkError, data.yesterday.networkError),
            icon: 'ApiOutlined',
            tone: 'orange',
            hint: `区间 ${formatNumber(data.rangeTotal.networkError)} 条 · 累计 ${formatNumber(data.total.networkError)} 条`,
            spark: data.networkError,
        },
        {
            title: '今日慢接口',
            value: formatNumber(data.today.networkStability),
            ...buildDelta(data.today.networkStability, data.yesterday.networkStability),
            icon: 'ClockCircleOutlined',
            tone: 'blue',
            hint: `区间 ${formatNumber(data.rangeTotal.networkStability)} 条 · 累计 ${formatNumber(data.total.networkStability)} 条`,
            spark: data.networkStability,
        },
        {
            title: '今日性能异常',
            value: formatNumber(data.today.webStability),
            ...buildDelta(data.today.webStability, data.yesterday.webStability),
            icon: 'ThunderboltOutlined',
            tone: 'green',
            hint: `区间 ${formatNumber(data.rangeTotal.webStability)} 条 · 累计 ${formatNumber(data.total.webStability)} 条`,
            spark: data.webStability,
        },
    ];
});

const trendPrimary = computed<ChartSeries>(() => ({
    name: '页面报错',
    values: summary.value?.webError || [],
    color: '#2563eb',
    unit: ' 条',
}));

const trendSecondary = computed<ChartSeries>(() => ({
    name: '接口报错',
    values: summary.value?.networkError || [],
    color: '#f43f5e',
    unit: ' 条',
}));

const errorDistribution = computed<ErrorSlice[]>(() => {
    const data = summary.value;
    if (!data) {
        return [];
    }
    const merged = new Map<string, number>();
    data.errorTypes.forEach(item => {
        const label = ERROR_TYPE_LABELS[item.type] || item.type || '其他错误';
        merged.set(label, (merged.get(label) || 0) + item.count);
    });
    const items: ErrorSlice[] = [];
    let colorIndex = 0;
    merged.forEach((value, label) => {
        if (value > 0) {
            items.push({ label, value, color: ERROR_COLORS[colorIndex % ERROR_COLORS.length] });
            colorIndex += 1;
        }
    });
    if (data.rangeTotal.networkError > 0) {
        items.push({
            label: '接口错误',
            value: data.rangeTotal.networkError,
            color: ERROR_COLORS[colorIndex % ERROR_COLORS.length],
        });
    }
    return items;
});

const errorTotal = computed(() => errorDistribution.value.reduce((sum, item) => sum + item.value, 0));

const reportTotal = computed(() => {
    if (!summary.value) {
        return 0;
    }
    return sumCounts(summary.value.rangeTotal);
});

const percentOfTotal = (value: number) => {
    if (reportTotal.value <= 0) {
        return 0;
    }
    return Number(((value / reportTotal.value) * 100).toFixed(1));
};

const gauges = computed<GaugeItem[]>(() => {
    const counts = summary.value?.rangeTotal || zeroCounts();
    return [
        { label: '页面报错', value: percentOfTotal(counts.webError), color: '#f43f5e', hint: `${formatNumber(counts.webError)} 条` },
        { label: '接口报错', value: percentOfTotal(counts.networkError), color: '#fb923c', hint: `${formatNumber(counts.networkError)} 条` },
        { label: '慢接口', value: percentOfTotal(counts.networkStability), color: '#2563eb', hint: `${formatNumber(counts.networkStability)} 条` },
        { label: '性能异常', value: percentOfTotal(counts.webStability), color: '#8b5cf6', hint: `${formatNumber(counts.webStability)} 条` },
    ];
});

const slowInterfaces = computed<InterfaceItem[]>(() => {
    const list = summary.value?.topSlow || [];
    return list.map(item => {
        const duration = Math.round(item.avgDuration || 0);
        return {
            name: item.pathname || '-',
            method: (item.method || 'GET').toUpperCase(),
            duration,
            tone: duration >= 1000 ? 'danger' : duration >= 500 ? 'warning' : 'healthy',
        };
    });
});

const maxDuration = computed(() => Math.max(...slowInterfaces.value.map(item => item.duration), 1));

const alarmItems = computed<AlarmConfigItem[]>(() => {
    const config = alarm.value;
    const enabled = !!config?.OpenAlarm;
    const dingConfigured = !!(config?.AccessToken && config?.Secret);
    const feishuConfigured = !!config?.FeishuWebhook;
    return [
        {
            name: '告警通知',
            value: enabled ? '已开启' : '未开启',
            tone: enabled ? 'healthy' : 'warning',
            icon: 'NotificationOutlined',
        },
        {
            name: '钉钉机器人',
            value: dingConfigured ? '已配置' : '未配置',
            tone: dingConfigured ? 'healthy' : 'warning',
            icon: 'RobotOutlined',
        },
        {
            name: '飞书机器人',
            value: feishuConfigured ? '已配置' : '未配置',
            tone: feishuConfigured ? 'healthy' : 'warning',
            icon: 'SendOutlined',
        },
        {
            name: '告警域名',
            value: config?.AlarmDomain || '全部域名',
            tone: 'healthy',
            icon: 'GlobalOutlined',
        },
        {
            name: '告警静默',
            value: config && config.AlarmInterval > 0 ? `${config.AlarmInterval} 秒` : '全局默认',
            tone: 'healthy',
            icon: 'ClockCircleOutlined',
        },
    ];
});

onMounted(loadInitialData);
</script>

<style lang="less" scoped>
.dashboard-page {
    --ink: #0f172a;
    --muted: #64748b;
    --line: #e2e8f0;
    min-height: calc(100% + 48px);
    margin: -24px;
    padding: 28px;
    overflow: hidden;
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    background:
        radial-gradient(circle at 8% 0%, rgba(56, 189, 248, 0.14), transparent 30%),
        radial-gradient(circle at 92% 6%, rgba(99, 102, 241, 0.14), transparent 32%),
        linear-gradient(180deg, #f5f8ff 0%, #eef3fb 48%, #f7f9fc 100%);
}

.hero-panel {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 28px;
    margin-bottom: 22px;
    padding: 30px 34px;
    overflow: hidden;
    border-radius: 26px;
    background: linear-gradient(125deg, #0b1220 0%, #172554 45%, #0e4f8a 100%);
    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22);
    color: #fff;

    &::after {
        content: '';
        position: absolute;
        inset: 0;
        background-image:
            linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
        background-size: 36px 36px;
        mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.7), transparent 85%);
        pointer-events: none;
    }

    h1 {
        margin: 10px 0 12px;
        color: #fff;
        font-size: 34px;
        line-height: 1.2;
        letter-spacing: 0.01em;
    }

    p {
        max-width: 760px;
        margin: 0;
        color: rgba(226, 232, 240, 0.82);
        line-height: 1.7;
    }
}

.hero-panel__content {
    position: relative;
    z-index: 1;
    flex: 1;
    min-width: 0;
}

.hero-panel__glow {
    position: absolute;
    border-radius: 50%;
    pointer-events: none;
    filter: blur(10px);

    &--one {
        top: -80px;
        right: 16%;
        width: 220px;
        height: 220px;
        background: radial-gradient(circle, rgba(34, 211, 238, 0.45), transparent 68%);
    }

    &--two {
        bottom: -110px;
        left: 22%;
        width: 260px;
        height: 260px;
        background: radial-gradient(circle, rgba(129, 140, 248, 0.4), transparent 70%);
    }
}

.eyebrow {
    font-size: 12px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: rgba(186, 230, 253, 0.82);
}

.endpoint {
    display: inline-block;
    margin-left: 8px;
    padding: 2px 10px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.1);
    color: #e0f2fe;
    font-size: 12px;
}

.hero-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin-top: 20px;
}

.status-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border: 1px solid rgba(74, 222, 128, 0.35);
    border-radius: 999px;
    background: rgba(34, 197, 94, 0.12);
    color: #bbf7d0;
    font-size: 12px;

    &.is-warning {
        border-color: rgba(251, 191, 36, 0.35);
        background: rgba(245, 158, 11, 0.14);
        color: #fde68a;

        .status-pill__dot {
            background: #fbbf24;
        }
    }

    &.is-danger {
        border-color: rgba(248, 113, 113, 0.4);
        background: rgba(239, 68, 68, 0.14);
        color: #fecaca;

        .status-pill__dot {
            background: #f87171;
        }
    }

    &.is-loading {
        border-color: rgba(125, 211, 252, 0.35);
        background: rgba(14, 165, 233, 0.14);
        color: #bae6fd;

        .status-pill__dot {
            background: #38bdf8;
        }
    }
}

.status-pill__dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #4ade80;
    animation: status-pulse 2.2s infinite;
}

@keyframes status-pulse {
    0% {
        box-shadow: 0 0 0 0 rgba(74, 222, 128, 0.65);
    }

    70% {
        box-shadow: 0 0 0 8px rgba(74, 222, 128, 0);
    }

    100% {
        box-shadow: 0 0 0 0 rgba(74, 222, 128, 0);
    }
}

.domain-picker {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: rgba(226, 232, 240, 0.72);
    font-size: 12px;
}

.domain-select {
    max-width: 220px;
    padding: 6px 28px 6px 12px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
    outline: none;
    background-color: rgba(15, 23, 42, 0.35);
    background-image: url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23cbd5e1' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 10px center;
    color: #e2e8f0;
    font-size: 12px;
    cursor: pointer;
    appearance: none;

    &:disabled {
        opacity: 0.6;
        cursor: default;
    }

    option {
        background: #fff;
        color: #0f172a;
    }
}

.range-switch {
    display: inline-flex;
    padding: 3px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.28);
}

.range-switch__btn {
    padding: 5px 14px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: rgba(226, 232, 240, 0.78);
    font-size: 12px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
        color: #fff;
    }

    &.is-active {
        background: #fff;
        color: #0f172a;
        font-weight: 600;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.25);
    }
}

.refresh-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.28);
    color: #e2e8f0;
    font-size: 12px;
    cursor: pointer;
    transition: background-color 0.2s ease, opacity 0.2s ease;

    &:hover {
        background: rgba(255, 255, 255, 0.12);
    }

    &:disabled {
        opacity: 0.6;
        cursor: default;
    }

    .is-spinning {
        animation: spin 1s linear infinite;
    }
}

@keyframes spin {
    from {
        transform: rotate(0deg);
    }

    to {
        transform: rotate(360deg);
    }
}

.hero-health {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 16px 22px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 22px;
    background: rgba(15, 23, 42, 0.28);
    backdrop-filter: blur(10px);
}

.hero-health__ring {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 118px;
    height: 118px;
    border-radius: 50%;
    background: conic-gradient(#22d3ee var(--score), rgba(255, 255, 255, 0.14) 0);
    box-shadow: 0 0 30px rgba(34, 211, 238, 0.25);
}

.hero-health__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 96px;
    height: 96px;
    border-radius: 50%;
    background: #0b1730;

    strong {
        font-size: 28px;
        line-height: 1.1;
        font-variant-numeric: tabular-nums;
    }

    span {
        margin-top: 2px;
        color: rgba(226, 232, 240, 0.7);
        font-size: 11px;
        letter-spacing: 0.08em;
    }
}

.hero-health__meta {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    color: rgba(226, 232, 240, 0.72);
    font-size: 12px;

    strong {
        color: #67e8f9;
    }
}

.stats-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 20px;
}

.stats-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 18px 18px 16px;
    overflow: hidden;
    border: 1px solid rgba(226, 232, 240, 0.8);
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.92);
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.06);
    transition: transform 0.25s ease, box-shadow 0.25s ease;

    &::before {
        content: '';
        position: absolute;
        top: 0;
        right: 0;
        left: 0;
        height: 3px;
        background: var(--accent);
        opacity: 0.9;
    }

    &:hover {
        transform: translateY(-3px);
        box-shadow: 0 20px 44px rgba(15, 23, 42, 0.1);
    }

    &.is-blue {
        --accent: #2563eb;
        --accent-soft: rgba(37, 99, 235, 0.12);
    }

    &.is-red {
        --accent: #f43f5e;
        --accent-soft: rgba(244, 63, 94, 0.12);
    }

    &.is-orange {
        --accent: #f59e0b;
        --accent-soft: rgba(245, 158, 11, 0.14);
    }

    &.is-green {
        --accent: #10b981;
        --accent-soft: rgba(16, 185, 129, 0.12);
    }
}

.stats-card__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.stats-card__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    border-radius: 13px;
    background: var(--accent-soft);
    color: var(--accent);
    font-size: 20px;
}

.stats-card__delta {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;

    &.is-positive {
        color: #047857;
        background: rgba(16, 185, 129, 0.1);
    }

    &.is-negative {
        color: #be123c;
        background: rgba(244, 63, 94, 0.1);
    }
}

.stats-card__title {
    color: var(--muted);
    font-size: 13px;
}

.stats-card__value {
    color: var(--ink);
    font-size: 28px;
    line-height: 1.15;
    letter-spacing: -0.01em;
    font-variant-numeric: tabular-nums;
}

.stats-card__chart {
    height: 44px;
    margin: 2px -2px 0;
}

.stats-card__hint {
    color: #94a3b8;
    font-size: 12px;
}

.dashboard-main {
    display: grid;
    grid-template-columns: minmax(0, 1.9fr) minmax(300px, 1fr);
    gap: 16px;
    margin-bottom: 16px;
}

.dashboard-secondary {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 22px;
}

.panel-card {
    padding: 20px 22px;
    border: 1px solid rgba(226, 232, 240, 0.82);
    border-radius: 22px;
    background: rgba(255, 255, 255, 0.94);
    box-shadow: 0 14px 36px rgba(15, 23, 42, 0.06);
}

.panel-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 14px;

    h2 {
        margin: 0 0 4px;
        color: var(--ink);
        font-size: 16px;
        font-weight: 700;
    }

    p {
        margin: 0;
        color: #94a3b8;
        font-size: 12px;
    }
}

.panel-chip {
    flex: 0 0 auto;
    padding: 4px 10px;
    border-radius: 999px;
    background: #f1f5f9;
    color: #64748b;
    font-size: 12px;
}

.gauge-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 6px;
    padding-top: 6px;
}

.chart-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 160px;
    color: #94a3b8;
    font-size: 13px;
}

.slow-list,
.service-list {
    display: grid;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
}

.slow-item {
    display: grid;
    gap: 6px;
}

.slow-item__head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    font-size: 12px;
}

.slow-item__index {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border-radius: 6px;
    background: #f1f5f9;
    color: #64748b;
    font-size: 11px;
    font-weight: 700;
}

.slow-item__method {
    flex: 0 0 auto;
    padding: 1px 6px;
    border-radius: 5px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.04em;

    &.is-get {
        background: rgba(14, 165, 233, 0.12);
        color: #0284c7;
    }

    &.is-post {
        background: rgba(139, 92, 246, 0.12);
        color: #7c3aed;
    }
}

.slow-item__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: #334155;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.slow-item__duration {
    flex: 0 0 auto;
    color: var(--ink);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
}

.slow-item__bar {
    height: 6px;
    overflow: hidden;
    border-radius: 999px;
    background: #eef2f7;
}

.slow-item__fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, #38bdf8, #2563eb);
    transition: width 0.6s ease;

    &.is-warning {
        background: linear-gradient(90deg, #fbbf24, #f97316);
    }

    &.is-danger {
        background: linear-gradient(90deg, #fb7185, #e11d48);
    }
}

.service-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 14px;
    background: #f8fafc;
    transition: background-color 0.2s ease;

    &:hover {
        background: #f1f5f9;
    }
}

.service-item__main {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
}

.service-item__icon {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: #fff;
    color: #2563eb;
    font-size: 16px;
    box-shadow: 0 4px 10px rgba(15, 23, 42, 0.05);
}

.service-item__info {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
}

.service-item__name {
    color: #334155;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
}

.service-item__status {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 6px;
    max-width: 150px;
    padding: 3px 8px;
    overflow: hidden;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;

    &.is-healthy {
        color: #047857;
        background: rgba(16, 185, 129, 0.12);

        .service-item__dot {
            background: #10b981;
        }
    }

    &.is-warning {
        color: #b45309;
        background: rgba(245, 158, 11, 0.14);

        .service-item__dot {
            background: #f59e0b;
        }
    }

    &.is-danger {
        color: #be123c;
        background: rgba(244, 63, 94, 0.12);

        .service-item__dot {
            background: #f43f5e;
        }
    }
}

.service-item__dot {
    flex: 0 0 auto;
    width: 6px;
    height: 6px;
    border-radius: 50%;
}

.state-panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 280px;
    margin-bottom: 22px;
    text-align: center;

    h3 {
        margin: 8px 0 0;
        color: var(--ink);
        font-size: 16px;
    }

    p {
        margin: 0;
        color: #94a3b8;
        font-size: 13px;
    }
}

.state-panel__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    border-radius: 18px;
    background: rgba(37, 99, 235, 0.1);
    color: #2563eb;
    font-size: 24px;

    &.is-danger {
        background: rgba(244, 63, 94, 0.1);
        color: #f43f5e;
    }
}

.state-panel__spinner {
    width: 36px;
    height: 36px;
    border: 3px solid #e2e8f0;
    border-top-color: #2563eb;
    border-radius: 50%;
    animation: spin 0.9s linear infinite;
}

.state-panel__btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
    padding: 8px 16px;
    border: none;
    border-radius: 999px;
    background: #2563eb;
    color: #fff;
    font-size: 13px;
    cursor: pointer;
    transition: background-color 0.2s ease;

    &:hover {
        background: #1d4ed8;
    }
}

.quick-actions {
    margin-bottom: 4px;
}

.section-head {
    margin-bottom: 12px;

    h2 {
        margin: 0 0 4px;
        color: var(--ink);
        font-size: 16px;
    }

    p {
        margin: 0;
        color: #94a3b8;
        font-size: 12px;
    }
}

.quick-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
}

.quick-entry {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px;
    border: 1px solid rgba(226, 232, 240, 0.85);
    border-radius: 18px;
    background: rgba(255, 255, 255, 0.9);
    color: inherit;
    text-decoration: none;
    box-shadow: 0 10px 26px rgba(15, 23, 42, 0.05);
    transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;

    &:hover {
        transform: translateY(-2px);
        border-color: rgba(37, 99, 235, 0.35);
        box-shadow: 0 18px 36px rgba(37, 99, 235, 0.12);

        .quick-entry__icon {
            background: #2563eb;
            color: #fff;
        }

        .quick-entry__arrow {
            color: #2563eb;
            transform: translateX(3px);
        }
    }
}

.quick-entry__icon {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    border-radius: 13px;
    background: rgba(37, 99, 235, 0.1);
    color: #2563eb;
    font-size: 19px;
    transition: all 0.22s ease;
}

.quick-entry__body {
    flex: 1;
    min-width: 0;
}

.quick-entry__title {
    color: var(--ink);
    font-size: 14px;
    font-weight: 600;
}

.quick-entry__desc {
    margin-top: 2px;
    color: #94a3b8;
    font-size: 12px;
    line-height: 1.5;
}

.quick-entry__arrow {
    color: #cbd5e1;
    font-size: 14px;
    transition: all 0.22s ease;
}

@media (max-width: 1280px) {
    .stats-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .dashboard-secondary {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .service-card {
        grid-column: span 2;
    }

    .quick-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (max-width: 1024px) {
    .dashboard-main {
        grid-template-columns: 1fr;
    }

    .hero-panel {
        flex-direction: column;
        align-items: stretch;
    }

    .hero-health {
        flex-direction: row;
        justify-content: center;
    }
}

@media (max-width: 768px) {
    .dashboard-page {
        padding: 16px;
    }

    .hero-panel {
        padding: 22px;
    }

    .stats-grid,
    .dashboard-secondary,
    .quick-grid {
        grid-template-columns: 1fr;
    }

    .service-card {
        grid-column: auto;
    }

    .hero-health {
        flex-direction: column;
    }
}

@media (prefers-reduced-motion: reduce) {
    .stats-card,
    .quick-entry,
    .quick-entry__icon,
    .quick-entry__arrow,
    .status-pill__dot,
    .state-panel__spinner {
        animation: none;
        transition: none;
    }
}
</style>
