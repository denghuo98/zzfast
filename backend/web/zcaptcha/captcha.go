package zcaptcha

import (
	"context"
	"image/color"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/grand"
	"github.com/gogf/gf/v2/text/gstr"
	"github.com/mojocn/base64Captcha"
)

// store 验证码存储方式
var store = base64Captcha.DefaultMemStore

// Generate 生成验证码
func Generate(ctx context.Context) (id string, base64 string) {
	// 字符
	//	driver := &base64Captcha.DriverString{
	//		Height: 42,
	//		Width:  100,
	//		//NoiseCount:      50,
	//		//ShowLineOptions: 20,
	//		Length: 4,
	//		BgColor: &color.RGBA{
	//			R: 255,
	//			G: 250,
	//			B: 250,
	//			A: 250,
	//		},
	//		Source: "0123456789", // abcdefghjkmnpqrstuvwxyz23456789
	//		Fonts:  []string{"chromohv.ttf"},
	//	}

	// 算数
	driver := &base64Captcha.DriverMath{
		Height:          42,
		Width:           100,
		NoiseCount:      0,
		ShowLineOptions: 0,
		BgColor: &color.RGBA{
			R: 255,
			G: 255,
			B: 255,
			A: 255,
		},
		Fonts: []string{"chromohv.ttf"},
	}

	c := base64Captcha.NewCaptcha(driver.ConvertFonts(), store)
	id, base64, _, err := c.Generate()
	if err != nil {
		g.Log().Errorf(ctx, "验证码生成失败: %+v", err)
	}
	return
}

// Verify 验证输入的验证码是否正确
func Verify(id, answer string) bool {
	if id == "" || answer == "" {
		return false
	}
	return store.Verify(id, gstr.ToLower(answer), true)
}

// sliderAnswer 滑块凭证通过后服务端保存的固定答案
const sliderAnswer = "slider-pass"

// NewSlider 签发一个滑块验证凭证。

// 凭证与图形验证码共用同一存储，一次性使用，Verify(id, sliderAnswer) 通过后立即失效。
func NewSlider(ctx context.Context) (id string) {
	id = grand.S(32)
	if err := store.Set(id, sliderAnswer); err != nil {
		g.Log().Errorf(ctx, "滑块凭证写入失败: %+v", err)
		return ""
	}
	return id
}

// VerifySlider 校验滑块凭证是否有效。
func VerifySlider(id string) bool {
	if id == "" {
		return false
	}
	return store.Verify(id, sliderAnswer, true)
}
