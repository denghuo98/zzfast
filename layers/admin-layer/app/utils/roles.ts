export const SUPER_ROLE = 'super'

export type RoleLike = { key: string }

export function checkRole(
  roles: RoleLike[],
  requiredRoles: string | string[] | undefined,
): boolean {
  if (roles.some(role => role.key === SUPER_ROLE)) return true

  const required = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles]
  return required.some(requiredRole =>
    roles.some(role => role.key === requiredRole),
  )
}
