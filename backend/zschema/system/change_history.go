package system

import (
	"github.com/denghuo98/zzfast/internal/model/entity"
	"github.com/denghuo98/zzfast/zschema/zform"
)

// ChangeHistoryAction identifies the kind of write operation.
type ChangeHistoryAction string

const (
	ChangeHistoryActionCreate ChangeHistoryAction = "create"
	ChangeHistoryActionUpdate ChangeHistoryAction = "update"
	ChangeHistoryActionDelete ChangeHistoryAction = "delete"
)

// ChangeHistoryActor is an optional operator override for background jobs.
type ChangeHistoryActor struct {
	Id       int64  `json:"id"       dc:"操作人ID"`
	Username string `json:"username" dc:"操作人账号"`
	RealName string `json:"realName" dc:"操作人姓名"`
	Avatar   string `json:"avatar"   dc:"操作人头像"`
}

// ChangeHistoryRecordInput describes one record change to persist.
type ChangeHistoryRecordInput struct {
	BizType      string              `json:"bizType"      dc:"业务类型"`
	BizId        string              `json:"bizId"        dc:"业务ID"`
	BizTitle     string              `json:"bizTitle"     dc:"业务标题"`
	Action       ChangeHistoryAction `json:"action"       dc:"操作类型"`
	Old          interface{}         `json:"old"          dc:"变更前数据"`
	New          interface{}         `json:"new"          dc:"变更后数据"`
	Labels       map[string]string   `json:"labels"       dc:"字段标签"`
	IgnoreFields []string            `json:"ignoreFields" dc:"忽略字段"`
	MaskFields   []string            `json:"maskFields"   dc:"脱敏字段"`
	RowKeys      map[string]string   `json:"rowKeys"      dc:"明细行匹配字段"`
	HideColumns  []string            `json:"hideColumns"  dc:"隐藏的明细列"`
	Actor        *ChangeHistoryActor `json:"actor"        dc:"操作人覆盖"`
	BatchId      string              `json:"batchId"      dc:"批次ID"`
}

// ChangeHistoryRecordBatchInput describes a batch of record changes that share
// one batch id.
type ChangeHistoryRecordBatchInput struct {
	Items   []*ChangeHistoryRecordInput `json:"items"   dc:"变更记录列表"`
	BatchId string                      `json:"batchId" dc:"批次ID"`
}

// ChangeHistoryListInput is the query input for change history.
type ChangeHistoryListInput struct {
	zform.PageReq
	BizType    string `json:"bizType"    dc:"业务类型"`
	BizId      string `json:"bizId"      dc:"业务ID"`
	BatchId    string `json:"batchId"    dc:"批次ID"`
	Action     string `json:"action"     dc:"操作类型"`
	OperatorId int64  `json:"operatorId" dc:"操作人ID"`
	StartTime  string `json:"startTime"  dc:"开始时间"`
	EndTime    string `json:"endTime"    dc:"结束时间"`
}

// ChangeHistoryListOutput is the list response.
type ChangeHistoryListOutput struct {
	List []*entity.SysChangeHistory `json:"list" dc:"变更历史列表"`
}
