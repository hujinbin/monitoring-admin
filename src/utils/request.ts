import axios, { AxiosRequestConfig } from 'axios';
import { ICommonResponse } from '../interfaces/common';
import { message } from 'ant-design-vue';
import { getToken, clearAuth } from './auth';

const apiBaseURL =
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.DEV ? '/api' : 'https://monitor.leheavengame.com/api');

const instance = axios.create({
    baseURL: apiBaseURL,
    timeout: 15000,
});

instance.interceptors.request.use(
    config => {
        const token = getToken();
        if (token) {
            config.headers = config.headers || {};
            config.headers.Authentication = token;
        }
        return config;
    },
    error => Promise.reject(error),
);

instance.interceptors.response.use(
    res => res,
    err => Promise.reject(err),
);

const request = async <T = any>(config: AxiosRequestConfig): Promise<ICommonResponse<T>> => {
    try {
        const response = await instance(config);
        if (response.data.code === 401) {
            clearAuth();
        }
        if (response.data.code !== 200) {
            message.error(response.data.msg || '请求失败');
        }
        return response.data;
    } catch (err) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        const msg = err.message || '请求失败';
        return {
            code: -1000,
            msg,
            data: null as any,
        };
    }
};

export default request;
