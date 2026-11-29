package admin

import (
	"github.com/gogf/gf/v2/frame/g"

	adminApi "github.com/denghuo98/zzfast/zapi/admin"
)

var Notice = cNotice{}

type cNotice struct{}

// List 获取通知列表。业务实现接入前返回空列表。
func (c *cNotice) List(ctx g.Ctx, req *adminApi.NoticeListReq) (res *adminApi.NoticeListRes, err error) {
	res = new(adminApi.NoticeListRes)
	res.List = []*adminApi.NoticeItem{}
	return res, nil
}

// Read 标记通知已读。业务实现接入前为空操作。
func (c *cNotice) Read(ctx g.Ctx, req *adminApi.NoticeReadReq) (res *adminApi.NoticeReadRes, err error) {
	return &adminApi.NoticeReadRes{}, nil
}
