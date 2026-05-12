import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { ProLayout } from '@ant-design/pro-components';
import {
  DashboardOutlined,
  ProjectOutlined,
  ScheduleOutlined,
  FileSearchOutlined,
  BugOutlined,
  FileTextOutlined,
  BarChartOutlined,
  AppstoreOutlined,
  LogoutOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Dropdown, Space, Typography } from 'antd';
import type { MenuProps } from 'antd';

const { Text } = Typography;

const menuRoutes = {
  routes: [
    {
      path: '/',
      name: '仪表盘',
      icon: <DashboardOutlined />,
    },
    {
      path: '/projects',
      name: '项目管理',
      icon: <ProjectOutlined />,
    },
    {
      path: '/roadmap',
      name: '路线图',
      icon: <ScheduleOutlined />,
    },
    {
      path: '/requirements',
      name: '需求管理',
      icon: <FileSearchOutlined />,
    },
    {
      path: '/badcases',
      name: 'Bad Case',
      icon: <BugOutlined />,
    },
    {
      path: '/activities',
      name: '活动日志',
      icon: <FileTextOutlined />,
    },
    {
      path: '/templates',
      name: '项目模板',
      icon: <AppstoreOutlined />,
    },
    {
      path: '/reports',
      name: '报表中心',
      icon: <BarChartOutlined />,
    },
  ],
};

function getStoredUser(): { username: string; role: string } | null {
  try {
    const raw = localStorage.getItem('user');
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return null;
}

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = getStoredUser();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  const dropdownItems: MenuProps['items'] = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  return (
    <ProLayout
      title="AI-PMO"
      logo={false}
      layout="mix"
      fixSiderbar
      navTheme="realDark"
      contentStyle={{ padding: 24 }}
      location={{ pathname: location.pathname }}
      route={menuRoutes}
      menuItemRender={(item, dom) => (
        <div onClick={() => item.path && navigate(item.path)}>{dom}</div>
      )}
      actionsRender={() => [
        <Dropdown key="user-menu" menu={{ items: dropdownItems }} placement="bottomRight">
          <Space style={{ cursor: 'pointer', color: '#fff', padding: '0 12px' }}>
            <UserOutlined />
            <Text style={{ color: '#fff', fontSize: 14 }}>
              {currentUser?.username || '未知用户'}
              {currentUser?.role ? ` (${currentUser.role})` : ''}
            </Text>
          </Space>
        </Dropdown>,
      ]}
    >
      <Outlet />
    </ProLayout>
  );
}
