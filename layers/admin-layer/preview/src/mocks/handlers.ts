import { delay, http, HttpResponse } from 'msw'
import { menus } from '../data/menus'
import { roles, users } from '../data/users'

const success = <T>(data: T) => ({
  code: 0,
  message: 'ok',
  data,
  timestamp: Date.now(),
  traceID: 'preview',
})

function paginate<T>(items: T[], page = 1, pageSize = 10, keyword?: string, searchKeys: Array<keyof T> = []) {
  const filtered = keyword
    ? items.filter(item => searchKeys.some(key => String(item[key] ?? '').toLowerCase().includes(keyword.toLowerCase())))
    : items
  const start = (page - 1) * pageSize
  return {
    list: filtered.slice(start, start + pageSize),
    page,
    pageSize,
    pagination: true,
    pageCount: Math.ceil(filtered.length / pageSize),
    totalCount: filtered.length,
  }
}

export const handlers = [
  http.get('*/admin/member/info', async () => {
    await delay(120)
    return HttpResponse.json(success({
      id: 1,
      username: 'preview',
      realName: '预览用户',
      avatar: '',
      sex: 1,
      email: 'preview@example.com',
      mobile: '13800000000',
      roles: [roles[0]!],
    }))
  }),
  http.get('*/admin/member/list', async ({ request }) => {
    await delay(300)
    const url = new URL(request.url)
    const result = paginate(
      users,
      Number(url.searchParams.get('page') || 1),
      Number(url.searchParams.get('pageSize') || 10),
      url.searchParams.get('keyword') || url.searchParams.get('username') || undefined,
      ['username', 'realName', 'email'],
    )
    return HttpResponse.json(success(result))
  }),
  http.get('*/admin/role/list', async ({ request }) => {
    await delay(180)
    const url = new URL(request.url)
    return HttpResponse.json(success({
      list: roles,
      totalCount: roles.length,
      page: Number(url.searchParams.get('page') || 1),
      pageSize: Number(url.searchParams.get('pageSize') || 1000),
    }))
  }),
  http.get('*/admin/menu/list', async () => {
    await delay(180)
    return HttpResponse.json(success({ list: menus, totalCount: menus.length, page: 1, pageSize: 1000 }))
  }),
  http.get('*/admin/menu/dynamic', async () => {
    await delay(150)
    return HttpResponse.json(success({
      list: menus.map(menu => ({
        name: menu.name,
        path: menu.path,
        icon: menu.icon,
        meta: { label: menu.title, icon: menu.icon },
        children: menu.children?.map(child => ({
          name: child.name,
          path: child.path,
          icon: child.icon,
          meta: { label: child.title, icon: child.icon },
        })),
      })),
    }))
  }),
  http.get('*/admin/site/captcha', async () => {
    await delay(120)
    return HttpResponse.json(success({ id: 'preview', base64: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iNDAiPjx0ZXh0IHg9IjEwIiB5PSIyOCI+TUNRV0Y8L3RleHQ+PC9zdmc+' }))
  }),
  http.post('*/admin/site/account/login', async () => {
    await delay(220)
    return HttpResponse.json(success({ id: 1, username: 'preview', token: 'preview-token', expires: Date.now() + 86400000 }))
  }),
  http.post('*/admin/site/account/logout', async () => HttpResponse.json(success({}))),
  http.post('*/admin/menu/edit', async ({ request }) => {
    await delay(260)
    return HttpResponse.json(success(await request.json()))
  }),
  http.get('*/admin/notification/list', async () => HttpResponse.json(success({ list: [], unreadCount: 0 }))),
  http.get('*/admin/message/list', async () => HttpResponse.json(success({ list: [], unreadCount: 0 }))),
  http.get('*/admin/todo/list', async () => HttpResponse.json(success({ list: [], unreadCount: 0 }))),
]
