export default defineAppConfig({
  admin: {
    title: 'ZZAdmin',
    // 案例使用静态菜单，便于演示多布局与二级菜单（动态菜单只有一项测试菜单）
    menuUseDynamic: false,
    menu: [
      {
        label: '系统管理',
        icon: 'i-lucide-settings',
        children: [
          { label: '用户管理', to: '/system/user', icon: 'i-lucide-users' },
          { label: '角色管理', to: '/system/role', icon: 'i-lucide-shield' },
          { label: '菜单管理', to: '/system/menu', icon: 'i-lucide-menu' },
          { label: '登录日志', to: '/system/login-log', icon: 'i-lucide-scroll-text' },
          { label: '个人中心', to: '/system/profile', icon: 'i-lucide-user-round' },
        ],
      },
    ],
    homeRoute: '/system/user',
    login: {
      headline: '欢迎使用 ZZAdmin',
      description: '基于 zzfast 的通用管理后台，让管理更高效，让业务更卓越',
      formTitle: '欢迎回来',
      formSubtitle: '输入账号和密码登录',
      showThemeToggle: true,
    },
  },
  ui: {
    colors: {
      primary: 'violet',
      neutral: 'slate',
    },
  },
})
