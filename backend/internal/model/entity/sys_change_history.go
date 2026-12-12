// =================================================================================
// Code generated and maintained by GoFrame CLI tool. DO NOT EDIT.
// =================================================================================

package entity

import (
	"github.com/gogf/gf/v2/encoding/gjson"
	"github.com/gogf/gf/v2/os/gtime"
)

// SysChangeHistory is the golang structure for table sys_change_history.
type SysChangeHistory struct {
	Id               int64       `json:"id"               orm:"id"                 description:"历史ID"`
	BatchId          string      `json:"batchId"          orm:"batch_id"           description:"批次ID"`
	BizType          string      `json:"bizType"          orm:"biz_type"           description:"业务类型"`
	BizId            string      `json:"bizId"            orm:"biz_id"             description:"业务ID"`
	BizTitle         string      `json:"bizTitle"         orm:"biz_title"          description:"业务标题"`
	Action           string      `json:"action"           orm:"action"             description:"操作类型"`
	Diff             *gjson.Json `json:"diff"             orm:"diff"               description:"数据变更差异"`
	OperatorId       int64       `json:"operatorId"       orm:"operator_id"        description:"操作人ID"`
	OperatorName     string      `json:"operatorName"     orm:"operator_name"      description:"操作人账号"`
	OperatorRealName string      `json:"operatorRealName" orm:"operator_real_name" description:"操作人姓名"`
	OperatorAvatar   string      `json:"operatorAvatar"   orm:"operator_avatar"    description:"操作人头像"`
	Ip               string      `json:"ip"               orm:"ip"                 description:"客户端IP"`
	UserAgent        string      `json:"userAgent"        orm:"user_agent"         description:"UA信息"`
	RequestId        string      `json:"requestId"        orm:"request_id"         description:"请求ID"`
	CreatedAt        *gtime.Time `json:"createdAt"        orm:"created_at"         description:"创建时间"`
}
