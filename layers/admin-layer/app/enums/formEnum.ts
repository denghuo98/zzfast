/**
 * @deprecated 表格密度已提升为全局界面密度（`useAdminSettingsStore.density`），
 * 不再通过 `useTableStore` 单独配置。保留该枚举仅为兼容旧引用。
 */
export enum TableSizeEnum {
  DEFAULT = 'md',
  SMALL = 'sm',
  LARGE = 'lg'
}
