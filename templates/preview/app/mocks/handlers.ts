// MSW Mock handlers：拦截 /admin/* 请求返回测试数据。
// 通过 NUXT_PUBLIC_USE_MOCK=true 环境变量或 runtimeConfig.public.admin.useMock 控制。
import { http, HttpResponse } from 'msw'

const mockUsers = [
  { id: 1, name: '张三', email: 'zhangsan@example.com', role: 'admin', createdAt: '2025-01-15' },
  { id: 2, name: '李四', email: 'lisi@example.com', role: 'editor', createdAt: '2025-02-20' },
  { id: 3, name: '王五', email: 'wangwu@example.com', role: 'viewer', createdAt: '2025-03-10' },
]

const mockResponse = <T>(data: T) => ({ code: 0, message: 'ok', data })

const mockProjects = [
  {
    id: 1, name: '集团数字孪生平台', owner: '林晚', status: 'running', progress: 82,
    amount: 1250000, deadline: '2026-12-18',
    children: [
      { id: 11, name: '产线数据接入', owner: '赵一', status: 'running', progress: 64, amount: 420000, deadline: '2026-10-30' },
      { id: 12, name: '设备告警治理', owner: '钱二', status: 'review', progress: 35, amount: 180000, deadline: '2026-11-15' },
    ],
  },
  { id: 2, name: '供应链风控中台', owner: '陈树', status: 'review', progress: 54, amount: 880000, deadline: '2026-11-08' },
  { id: 3, name: '门店会员增长计划', owner: '周知', status: 'running', progress: 91, amount: 320000, deadline: '2026-09-30' },
  { id: 4, name: '财务自动化审计', owner: '吴一', status: 'closed', progress: 100, amount: 560000, deadline: '2026-08-20' },
  { id: 5, name: '统一权限与审计平台', owner: '郑安', status: 'running', progress: 47, amount: 730000, deadline: '2027-01-15' },
  { id: 6, name: '制造工单协同', owner: '王工', status: 'review', progress: 68, amount: 260000, deadline: '2026-12-01' },
  { id: 7, name: '低代码运营工作台', owner: '李术', status: 'running', progress: 73, amount: 410000, deadline: '2026-10-25' },
]

export const adminMockHandlers = [
  http.get('/admin/user/list', () => {
    return HttpResponse.json(mockResponse({ list: mockUsers, total: mockUsers.length }))
  }),

  http.get('/admin/project/list', ({ request }) => {
    const url = new URL(request.url)
    if (url.searchParams.get('fail') === 'true') {
      return HttpResponse.json({ code: 500, message: '模拟服务异常' }, { status: 500 })
    }
    return HttpResponse.json(mockResponse({ list: mockProjects, total: mockProjects.length }))
  }),

  http.get('/admin/role/list', () => {
    return HttpResponse.json(mockResponse({
      list: [
        { id: 1, name: '管理员', key: 'admin' },
        { id: 2, name: '编辑', key: 'editor' },
        { id: 3, name: '访客', key: 'viewer' },
      ],
      total: 3,
    }))
  }),

  http.get('/admin/menu/dynamic', () => {
    return HttpResponse.json(mockResponse([]))
  }),

  http.post('/admin/user/create', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>
    return HttpResponse.json(mockResponse({ id: mockUsers.length + 1, ...body }))
  }),
]
