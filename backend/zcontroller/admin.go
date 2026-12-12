package zcontroller

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"

	adminController "github.com/denghuo98/zzfast/zcontroller/admin"
	commonController "github.com/denghuo98/zzfast/zcontroller/common"
	payController "github.com/denghuo98/zzfast/zcontroller/pay"
	systemController "github.com/denghuo98/zzfast/zcontroller/system"
	"github.com/denghuo98/zzfast/zservice"
)

func Admin(ctx g.Ctx, group *ghttp.RouterGroup) {

	// 兼容后台登录入口
	group.ALL("/login", func(r *ghttp.Request) {
		r.Response.RedirectTo("/admin/login")
	})

	// 支付回调等公开接口
	group.Group("/pay", func(group *ghttp.RouterGroup) {
		group.Bind(payController.WechatNotify)
	})

	group.Group("/admin", func(group *ghttp.RouterGroup) {
		group.Bind(
			commonController.Site,       // 站点公共接口
			commonController.VerifyCode, // 验证码发送（匿名场景）
		)
		group.Middleware(zservice.Middleware().AdminAuth)
		group.Bind(
			adminController.Menu,
			adminController.Role,
			adminController.Member,
			adminController.Notice,
			adminController.ChangeHistory,
			systemController.SysLoginLog,
			commonController.Upload,
			adminController.VerifyCode,
		)
	})
}
