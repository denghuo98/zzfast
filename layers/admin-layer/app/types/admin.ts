/**
 * 管理后台菜单项配置
 */
export interface AdminMenuItem {
  /** 显示文本 */
  label: string
  /** 图标名称（支持 @nuxt/icon 格式，如 'i-lucide-home'） */
  icon?: string
  /** 路由路径 */
  to?: string
  /** 限制可见性：需要用户具备的角色列表（任一匹配即显示） */
  roles?: string[]
  /** 限制可见性：需要用户具备的权限列表 */
  permissions?: string[]
  /** 子菜单项 */
  children?: AdminMenuItem[]
  /** 徽标（数字或文本） */
  badge?: string | number
  /** 是否为外部链接 */
  external?: boolean
  /** 链接打开方式（external 为 true 时生效） */
  target?: string
  /** 在此项前添加分隔线 */
  divider?: boolean
  /** 强制隐藏（忽略角色/权限检查） */
  hidden?: boolean
}

/** 后端 /admin/menu/dynamic 返回的菜单项 */
export interface AdminMenuDynamicItem {
  name?: string
  path?: string
  icon?: string
  component?: string
  redirect?: string
  meta?: {
    label?: string
    icon?: string
    hidden?: boolean
    sort?: number
    isRoot?: boolean
  }
  children?: AdminMenuDynamicItem[]
}

/**
 * 管理后台主题配置
 */
export interface AdminTheme {
  /** 主色调（Tailwind 颜色名，如 'blue', 'indigo', 'violet'） */
  primary: string
  /** 圆角比例 */
  radius: number
  /** 灰色调（如 'slate', 'neutral', 'zinc'） */
  gray: string
}

/**
 * 管理后台全局配置
 */
export interface AdminLoginConfig {
  /** 品牌区主标题（默认「欢迎使用 {title}」） */
  headline?: string
  /** 品牌区描述文案 */
  description?: string
  /** 品牌区背景图片 URL（以 / 或 http 开头）；不配置时使用主题派生的网格 + 点阵背景 */
  backgroundImage?: string
  /** 背景图片显示方式，默认 cover */
  backgroundSize?: string
  /** 背景图片位置，默认 center */
  backgroundPosition?: string
  /** 背景图遮罩色，用于保证文字可读；默认按主题自动取半透明背景色 */
  backgroundOverlay?: string
  /** 表单区标题 */
  formTitle?: string
  /** 表单区副标题 */
  formSubtitle?: string
  /** 是否显示「忘记密码」链接；为 string 时作为跳转地址 */
  forgotPassword?: boolean | string
  /** 是否显示右上角主题切换按钮（默认显示） */
  showThemeToggle?: boolean
}

/** 全局界面密度：紧凑 / 默认 / 宽松 */
export type AdminDensity = 'compact' | 'default' | 'loose'

/** 顶栏配置 */
export interface AdminHeaderConfig {
  /**
   * 是否显示顶栏快速入口，默认 `true`。
   * 设为 `false` 隐藏；没有可用入口时也会自动隐藏。
   */
  fastEnter?: boolean
}

export interface AdminConfig {
  /** 应用标题 */
  title: string
  /** Logo：图片路径或图标名称；不配置时使用内置的 ZZ 几何图形 */
  logo?: string
  /** 侧边栏配置 */
  sidebar: {
    /** 默认是否折叠 */
    collapsed: boolean
    /** 展开宽度（px） */
    width: number
    /** 折叠宽度（px） */
    collapsedWidth: number
  }
  /** 菜单项列表 */
  menu: AdminMenuItem[]
  /** 是否使用后端动态菜单（/admin/menu/dynamic），默认 true；关闭时使用静态 menu 配置 */
  menuUseDynamic?: boolean
  /** 主题配置 */
  theme: AdminTheme
  /** 是否显示主题设置面板（默认隐藏，配置为 true 才在顶栏显示） */
  themePanel?: boolean
  /** 是否显示应用初始化启动画面（默认开启，配置为 false 可关闭） */
  splashScreen?: boolean
  /** 首页路由（访问 /admin 时重定向） */
  homeRoute: string
  /** 默认布局模式，切换后的选择会持久化到 localStorage */
  defaultLayout?: 'sidebar' | 'top' | 'mixed' | 'dual-column'
  /** 全局界面密度默认值；设置面板中的选择会覆盖并以 cookie 持久化 */
  density?: AdminDensity
  /** 顶栏配置 */
  header?: AdminHeaderConfig
  /** 登录页配置（均可选，不配置时使用默认文案） */
  login?: AdminLoginConfig
  /** 后台布局配置（均可选，不配置时使用默认值） */
  layout?: AdminLayoutConfig
  /** 顶栏快速入口（图标按钮 + 弹层网格）；未配置时从 samplesMenu 派生 */
  fastEnter?: AdminFastEnterItem[]
  /** 节日/节庆能力配置（可选，不配置时使用内置节日） */
  ceremony?: AdminCeremonyConfig
}

/** 顶栏快速入口项 */
export interface AdminFastEnterItem {
  /** 唯一标识（可选） */
  id?: string | number
  /** 入口名称 */
  label: string
  /** 图标名称（@nuxt/icon 格式） */
  icon?: string
  /** 跳转路由 */
  to?: string
}

/** 节日配置项 */
export interface AdminCeremonyFestival {
  /** 唯一标识，如 'new-year' */
  key: string
  /** 节日名称，如 '元旦' */
  name: string
  /** 月（1-12） */
  month: number
  /** 日（1-31） */
  day: number
  /** 默认祝福文案 */
  text?: string
}

/** 节日/节庆能力配置 */
export interface AdminCeremonyConfig {
  /** 是否启用节日能力，默认 true；false 时 useCeremony 返回空态 */
  enabled?: boolean
  /** 自定义节日列表（与内置节日合并；相同 key 会覆盖内置定义） */
  festivals?: AdminCeremonyFestival[]
  /** 按节日 key 覆盖祝福文案 */
  texts?: Record<string, string>
}

export interface AdminLayoutConfig {
  /** 顶栏基础高度（px），默认 60；实际高度会乘以界面密度系数（紧凑 0.9 / 默认 1 / 宽松 1.1） */
  headerHeight?: number
  /** 标签页栏基础高度（px），默认 40；同样跟随界面密度缩放 */
  tabHeight?: number
  /** 标签页样式：line 下划线 / card 卡片 / google Chrome 圆角，默认 line */
  tabStyle?: 'line' | 'card' | 'google'
  /** 是否将标签页固定在顶栏内（随 header 一起 sticky），默认 true */
  stickyTab?: boolean
  /** 页面切换动画：fade / slide-left / none，默认 fade */
  pageTransition?: 'fade' | 'slide-left' | 'none'
}
