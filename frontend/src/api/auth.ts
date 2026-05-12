import client from './client';

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    username: string;
    role: string;
  };
}

export interface UserProfile {
  id: number;
  username: string;
  role: string;
  createdAt: string;
}

/** 登录 */
export async function login(username: string, password: string): Promise<LoginResponse> {
  return client.post('/auth/login', { username, password });
}

/** 注册 */
export async function register(
  username: string,
  password: string,
  role?: string
): Promise<{ user: { id: number; username: string; role: string } }> {
  return client.post('/auth/register', { username, password, role });
}

/** 获取当前用户信息 */
export async function getProfile(): Promise<UserProfile> {
  return client.get('/auth/profile');
}
