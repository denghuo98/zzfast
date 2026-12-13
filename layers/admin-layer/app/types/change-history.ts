export type ChangeHistoryAction = 'create' | 'update' | 'delete'

export type ChangeHistoryDiffType = 'add' | 'delete' | 'change'

export interface ChangeHistoryDiffItem {
  path: string
  label: string
  type: ChangeHistoryDiffType
  old?: unknown
  new?: unknown
  kind?: 'table' | 'list'
  table?: ChangeHistoryTableDiff
  list?: ChangeHistoryListDiff
}

export interface ChangeHistoryTableColumn {
  key: string
  label: string
}

export interface ChangeHistoryTableCell {
  type?: ChangeHistoryDiffType
  old?: unknown
  new?: unknown
}

export interface ChangeHistoryTableRow {
  index: number
  key?: string
  type: ChangeHistoryDiffType
  cells: Record<string, ChangeHistoryTableCell>
}

export interface ChangeHistoryTableDiff {
  columns: ChangeHistoryTableColumn[]
  rows: ChangeHistoryTableRow[]
}

export interface ChangeHistoryListDiff {
  added?: unknown[]
  removed?: unknown[]
}

export interface ChangeHistoryItem {
  id: number
  batchId: string
  bizType: string
  bizId: string
  bizTitle: string
  action: ChangeHistoryAction
  diff: ChangeHistoryDiffItem[]
  operatorId: number
  operatorName: string
  operatorRealName: string
  operatorAvatar: string
  ip: string
  userAgent: string
  requestId: string
  createdAt: string
}

export interface ChangeHistoryQuery {
  page?: number
  pageSize?: number
  bizType?: string
  bizId?: string
  batchId?: string
  action?: ChangeHistoryAction
  operatorId?: number
  startTime?: string
  endTime?: string
}

export interface ChangeHistoryListResponse {
  list: ChangeHistoryItem[]
  totalCount: number
  page?: number
  pageSize?: number
  pageCount?: number
}

export type ChangeHistoryFetcher = (params: ChangeHistoryQuery) => Promise<ChangeHistoryListResponse>

export interface ChangeHistoryGroup {
  batchId: string
  operatorId: number
  operatorName: string
  operatorRealName: string
  operatorAvatar: string
  action: ChangeHistoryAction
  createdAt: string
  items: ChangeHistoryItem[]
}
