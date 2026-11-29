package admin

import (
	"github.com/gogf/gf/v2/frame/g"
)

// NoticeListReq 获取通知列表
type NoticeListReq struct {
	g.Meta `path:"/notice/list" method:"get" tags:"SYS-03-通知中心" summary:"获取通知列表"`
	Type   string `json:"type" dc:"通知类型：notification/message/todo，为空表示全部"`
}

type NoticeListRes struct {
	List  []*NoticeItem `json:"list" dc:"通知列表"`
	Total int           `json:"total" dc:"通知总数"`
}

type NoticeItem struct {
	Id          string `json:"id" dc:"通知 ID"`
	Type        string `json:"type" dc:"通知类型"`
	Title       string `json:"title" dc:"通知标题"`
	Description string `json:"description,omitempty" dc:"通知描述"`
	Timestamp   int64  `json:"timestamp" dc:"时间戳"`
	Read        bool   `json:"read" dc:"是否已读"`
	Avatar      string `json:"avatar,omitempty" dc:"头像"`
	Icon        string `json:"icon,omitempty" dc:"图标"`
}

// NoticeReadReq 标记通知已读
type NoticeReadReq struct {
	g.Meta     `path:"/notice/read" method:"post" tags:"SYS-03-通知中心" summary:"标记通知已读"`
	Id         string `json:"id" dc:"通知 ID，为空表示全部已读"`
	NoticeType string `json:"type" dc:"通知类型，仅全部已读时可指定"`
}

type NoticeReadRes struct {
}
