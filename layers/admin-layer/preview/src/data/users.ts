export const roles = [
  { id: 1, name: '超级管理员', key: 'super', remark: '拥有全部权限', sort: 1, status: 1 },
  { id: 2, name: '管理员', key: 'admin', remark: '常规管理权限', sort: 2, status: 1 },
  { id: 3, name: '访客', key: 'guest', remark: '只读访问', sort: 3, status: 2 },
]

const usernames = ['zhang.san', 'li.si', 'wang.wu', 'zhao.liu', 'chen.qi', 'sun.ba', 'zhou.jiu', 'wu.shi', 'zheng.eleven', 'lin.twelve', 'huang.thirteen']

export const users = usernames.map((username, index) => ({
  id: index + 1,
  deptId: (index % 3) + 1,
  username,
  realName: `示例用户${index + 1}`,
  avatar: '',
  sex: (index % 2) + 1,
  email: `${username}@example.com`,
  mobile: `138${String(index).padStart(8, '0')}`,
  lastActiveAt: '2026-11-28 10:30:00',
  remark: '预览数据',
  status: index % 5 === 4 ? 2 : 1,
  createdAt: '2026-11-01 09:00:00',
  updatedAt: '2026-11-28 09:00:00',
  roleIds: [roles[index % roles.length]!.id],
  roles: [roles[index % roles.length]!],
}))
