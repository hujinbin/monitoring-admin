const TOKEN_KEY = 'monitoring_admin_token';
const USER_KEY = 'monitoring_admin_user';

export interface AuthUser {
    id: number;
    userName: string;
    role: number;
    apiKey: string;
}

export const setAuth = (token: string, user?: AuthUser): void => {
    localStorage.setItem(TOKEN_KEY, token);
    if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
};

export const getToken = (): string => localStorage.getItem(TOKEN_KEY) || '';

export const getAuthUser = (): AuthUser | null => {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
        return null;
    }
    try {
        return JSON.parse(raw) as AuthUser;
    } catch (error) {
        return null;
    }
};

export const clearAuth = (): void => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
};
