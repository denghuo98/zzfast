export const SUPER_ROLE = 'super'

export type RoleLike = { key: string }

export function checkRole(
  roles: RoleLike[],
  requiredRoles: string | string[] | undefined,
): boolean {
  const required = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles]
  // 显式空数组表示“无人可见”，即使是超管也不放行
  if (required.length === 0) return false
  if (roles.some(role => role.key === SUPER_ROLE)) return true

  return required.some(requiredRole =>
    roles.some(role => role.key === requiredRole),
  )
}
