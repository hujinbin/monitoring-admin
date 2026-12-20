import fetch from '../utils/request';

export interface AlarmInfo {
    Id: number;
    Uid: number;
    OpenAlarm: boolean;
    AccessToken: string;
    Secret: string;
    AtAll: boolean;
    Phone: string;
    AlarmDomain: string;
    FeishuWebhook: string;
    FeishuSecret: string;
    FeishuAtAll: boolean;
    AlarmInterval: number;
}

// 获取告警信息
export const getAlarmInfo = () =>
    fetch<AlarmInfo>({
        method: 'GET',
        url: '/alarm/info',
    });

// 设置告警信息
export const setAlarm = (data: Partial<AlarmInfo>) =>
    fetch<AlarmInfo>({
        method: 'POST',
        url: '/alarm/set',
        data,
    });
