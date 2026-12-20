import fetch from '../utils/request';

export interface DomainItem {
    Id: number;
    ApiKey: string;
    Domain: string;
}

// 获取域名列表
export const getDomainList = () =>
    fetch<{ list: DomainItem[]; page: number; total: number }>({
        method: 'GET',
        url: '/domain/list',
    });
