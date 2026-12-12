package admin

import (
	"github.com/gogf/gf/v2/frame/g"

	systemSchema "github.com/denghuo98/zzfast/zschema/system"
	"github.com/denghuo98/zzfast/zschema/zform"
)

// ChangeHistoryListReq 获取数据变更历史列表
type ChangeHistoryListReq struct {
	g.Meta `path:"/change-history/list" method:"get" tags:"SYS-11-变更历史" summary:"获取数据变更历史列表"`
	systemSchema.ChangeHistoryListInput
}

type ChangeHistoryListRes struct {
	zform.PageRes
	systemSchema.ChangeHistoryListOutput
}
