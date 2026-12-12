package admin

import (
	"github.com/gogf/gf/v2/frame/g"

	adminApi "github.com/denghuo98/zzfast/zapi/admin"
	"github.com/denghuo98/zzfast/zservice"
)

var ChangeHistory = cChangeHistory{}

type cChangeHistory struct{}

// List 获取数据变更历史列表
func (c *cChangeHistory) List(ctx g.Ctx, req *adminApi.ChangeHistoryListReq) (res *adminApi.ChangeHistoryListRes, err error) {
	out, totalCount, err := zservice.ChangeHistory().List(ctx, &req.ChangeHistoryListInput)
	if err != nil {
		return nil, err
	}
	res = new(adminApi.ChangeHistoryListRes)
	res.ChangeHistoryListOutput = *out
	res.PageRes.Pack(req, totalCount)
	return res, nil
}
