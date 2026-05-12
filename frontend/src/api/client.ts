import axios, { type AxiosResponse } from 'axios';
import type { ApiResponse } from '../types';

/** Axios 实例，统一处理 API 响应格式 */
const client = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器：自动附加 JWT token
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截器：提取 data 字段
client.interceptors.response.use(
  (response: AxiosResponse): any => {
    const res = response.data as ApiResponse<unknown>;
    if (res.code !== 0) {
      console.error('API 错误:', res.message);
      return Promise.reject(new Error(res.message));
    }
    return res.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // 仅在前端应用中跳转（避免在 node 环境报错）
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    console.error('请求失败:', error.message);
    return Promise.reject(error);
  }
);

export default client;
