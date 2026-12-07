package common

import (
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gmode"

	"github.com/denghuo98/zzfast/web/zcaptcha"
	commonApi "github.com/denghuo98/zzfast/zapi/common"
	"github.com/denghuo98/zzfast/zservice"
)

type cSite struct{}

var Site = cSite{}

func (c *cSite) Ping(ctx g.Ctx, req *commonApi.SitePingReq) (res *commonApi.SitePingRes, err error) {
	status := zservice.CommonSite().Ping(ctx)
	res = new(commonApi.SitePingRes)
	res.Status = status
	return
}

func (c *cSite) Captcha(ctx g.Ctx, req *commonApi.SiteCaptchaReq) (res *commonApi.SiteCaptchaRes, err error) {
	id, base64 := zcaptcha.Generate(ctx)
	res = new(commonApi.SiteCaptchaRes)
	res.Id = id
	res.Base64 = base64
	return
}

// SliderCaptcha 签发滑块验证凭证。前端滑块拖到底后调用，登录时通过 cid 字段回传。
func (c *cSite) SliderCaptcha(ctx g.Ctx, req *commonApi.SiteSliderCaptchaReq) (res *commonApi.SiteSliderCaptchaRes, err error) {
	id := zcaptcha.NewSlider(ctx)
	if id == "" {
		return nil, gerror.New("滑块凭证签发失败")
	}
	res = new(commonApi.SiteSliderCaptchaRes)
	res.Id = id
	return
}

func (c *cSite) AccountLogin(ctx g.Ctx, req *commonApi.SiteAccountLoginReq) (res *commonApi.SiteAccountLoginRes, err error) {
	// 验证码(开发环境不验证)：优先按滑块凭证校验，否则回退图形验证码
	if !gmode.IsDevelop() {
		if !zcaptcha.VerifySlider(req.Cid) && !zcaptcha.Verify(req.Cid, req.Code) {
			return nil, gerror.New("验证码错误")
		}
	}

	out, err := zservice.CommonSite().AccountLogin(ctx, &req.SiteAccountLoginInput)
	if err != nil {
		return nil, err
	}
	res = new(commonApi.SiteAccountLoginRes)
	res.SiteLoginOutput = *out
	return
}

func (c *cSite) Routes(ctx g.Ctx, req *commonApi.SiteRoutesReq) (res *commonApi.SiteRoutesRes, err error) {
	out, err := zservice.CommonSite().GetRoutes(ctx)
	if err != nil {
		return nil, err
	}
	res = new(commonApi.SiteRoutesRes)
	res.SiteRoutesOutput = *out
	return
}

func (c *cSite) AccountLogout(ctx g.Ctx, req *commonApi.SiteAccountLogoutReq) (res *commonApi.SiteAccountLogoutRes, err error) {
	if err = zservice.CommonSite().Logout(ctx); err != nil {
		return nil, err
	}
	res = &commonApi.SiteAccountLogoutRes{}
	return
}
