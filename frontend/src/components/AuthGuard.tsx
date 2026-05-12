import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';

interface AuthGuardProps {
  children: ReactNode;
}

/**
 * 认证守卫组件
 * 检查 localStorage 中的 token，无 token 则跳转到登录页
 */
export default function AuthGuard({ children }: AuthGuardProps) {
  const token = localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
