import fetch from '../utils/request';

export interface DashboardCounts {
    webError: number;
    networkError: number;
    networkStability: number;
    webStability: number;
}

export interface DashboardErrorType {
    type: string;
    count: number;
}

export interface DashboardSlowInterface {
    pathname: string;
    method: string;
    avgDuration: number;
    count: number;
}

export interface DashboardSummary {
    domainId: number;
    domain: string;
    days: number;
    dates: string[];
    webError: number[];
    networkError: number[];
    networkStability: number[];
    webStability: number[];
    today: DashboardCounts;
    yesterday: DashboardCounts;
    rangeTotal: DashboardCounts;
    total: DashboardCounts;
    errorTypes: DashboardErrorType[];
    topSlow: DashboardSlowInterface[];
}

// 获取监控总览数据
export const getDashboardSummary = (domainId: number, days: number) =>
    fetch<DashboardSummary>({
        method: 'GET',
        url: '/report/dashboard',
        params: { DomainId: domainId, days },
    });
