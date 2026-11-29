// 微信支付本地联调工具（临时测试用，不属于框架业务代码）。
//
// 用法示例：
//
//	go run ./examples/wechatpaytest -action native -out-trade-no TEST_001 -amount 1 \
//	  -description "测试商品" -notify-listen :8088 -wait 300
//
// 需要先把 config.yaml 的 pay.wechat 配好，并把 notifyUrl 指向可公网访问的
// https://你的域名/pay/wechat/notify（可用 cloudflared/ngrok 转发到 :8088）。
package main

import (
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"

	"github.com/denghuo98/zzfast/web/zwechatpay"
	paySchema "github.com/denghuo98/zzfast/zschema/pay"
	webSchema "github.com/denghuo98/zzfast/zschema/zweb"
)

func main() {
	var (
		configFile  = flag.String("config", "config.yaml", "配置文件路径")
		action      = flag.String("action", "native", "native | jsapi | query | refund | query-refund | close")
		outTradeNo  = flag.String("out-trade-no", "", "商户订单号")
		description = flag.String("description", "微信支付联调测试", "商品描述")
		amount      = flag.Int64("amount", 1, "金额（分）")
		openId      = flag.String("open-id", "", "JSAPI openid，传入则使用 JSAPI")
		outRefundNo = flag.String("out-refund-no", "", "商户退款单号")
		notifyURL   = flag.String("notify-url", "", "覆盖配置中的 notifyUrl")
		listen      = flag.String("notify-listen", ":8088", "本地回调监听地址")
		serveNotify = flag.Bool("serve-notify", true, "是否启动本地回调服务")
		wait        = flag.Int("wait", 300, "等待支付完成秒数")
		autoRefund  = flag.Bool("auto-refund", false, "支付成功后自动退款")
	)
	flag.Parse()

	ctx := gctx.New()
	cfg, err := loadConfig(ctx, *configFile)
	if err != nil {
		fatal(err)
	}
	if *notifyURL != "" {
		cfg.NotifyUrl = *notifyURL
	}
	zwechatpay.SetConfig(cfg)

	switch *action {
	case "native", "jsapi":
		if *outTradeNo == "" {
			*outTradeNo = fmt.Sprintf("TEST_%d", time.Now().Unix())
		}
		if *serveNotify {
			go startNotifyServer(*listen)
			fmt.Printf("本地回调服务已启动：http://127.0.0.1%s/pay/wechat/notify\n", *listen)
			fmt.Printf("请把公网 HTTPS 地址转发到该端口，并确保配置 notifyUrl 指向公网地址\n")
		}
		in := &paySchema.WechatPrepayInput{
			OutTradeNo:  *outTradeNo,
			Description: *description,
			Total:       *amount,
			OpenId:      *openId,
		}
		if *action == "jsapi" || *openId != "" {
			out, err := zwechatpay.JSAPI(ctx, in)
			if err != nil {
				fatal(err)
			}
			printJSON(out)
			return
		}
		out, err := zwechatpay.Native(ctx, in)
		if err != nil {
			fatal(err)
		}
		printJSON(out)
		fmt.Println("请用微信扫描上面的 codeUrl 完成支付")
		pollPaid(ctx, *outTradeNo, *wait, *autoRefund)
	case "query":
		out, err := zwechatpay.Query(ctx, required(*outTradeNo, "out-trade-no"))
		if err != nil {
			fatal(err)
		}
		printJSON(out)
	case "refund":
		out, err := zwechatpay.Refund(ctx, &paySchema.WechatRefundInput{
			OutTradeNo:  required(*outTradeNo, "out-trade-no"),
			OutRefundNo: required(*outRefundNo, "out-refund-no"),
			Refund:      *amount,
			Total:       *amount,
		})
		if err != nil {
			fatal(err)
		}
		printJSON(out)
	case "query-refund":
		out, err := zwechatpay.QueryRefund(ctx, required(*outRefundNo, "out-refund-no"))
		if err != nil {
			fatal(err)
		}
		printJSON(out)
	case "close":
		if err := zwechatpay.Close(ctx, required(*outTradeNo, "out-trade-no")); err != nil {
			fatal(err)
		}
		fmt.Println("关单成功")
	default:
		fatal(fmt.Errorf("未知 action: %s", *action))
	}
}

func loadConfig(ctx context.Context, file string) (*webSchema.WechatPayConfig, error) {
	adapter, err := gcfg.NewAdapterFile(file)
	if err != nil {
		return nil, err
	}
	conf := gcfg.NewWithAdapter(adapter)
	v, err := conf.Get(ctx, "pay.wechat")
	if err != nil {
		return nil, err
	}
	if v == nil || v.IsEmpty() {
		return nil, fmt.Errorf("配置文件中没有 pay.wechat")
	}
	cfg := &webSchema.WechatPayConfig{}
	if err = v.Struct(cfg); err != nil {
		return nil, err
	}
	if err = zwechatpay.Validate(cfg); err != nil {
		return nil, err
	}
	return cfg, nil
}

func startNotifyServer(listen string) {
	mux := http.NewServeMux()
	mux.HandleFunc("/pay/wechat/notify", func(w http.ResponseWriter, r *http.Request) {
		in, err := zwechatpay.ParseNotify(context.Background(), r)
		if err != nil {
			fmt.Printf("回调验签失败: %v\n", err)
			w.WriteHeader(http.StatusInternalServerError)
			_ = json.NewEncoder(w).Encode(map[string]string{"code": "FAIL", "message": "验签失败"})
			return
		}
		fmt.Println("收到微信支付回调:")
		printJSON(in)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]string{"code": "SUCCESS", "message": "成功"})
	})
	if err := http.ListenAndServe(listen, mux); err != nil {
		fmt.Printf("本地回调服务退出: %v\n", err)
	}
}

func pollPaid(ctx context.Context, outTradeNo string, waitSeconds int, autoRefund bool) {
	deadline := time.Now().Add(time.Duration(waitSeconds) * time.Second)
	for time.Now().Before(deadline) {
		time.Sleep(3 * time.Second)
		out, err := zwechatpay.Query(ctx, outTradeNo)
		if err != nil {
			fmt.Printf("查询失败: %v\n", err)
			continue
		}
		fmt.Printf("订单状态: %s %s\n", out.TradeState, out.TradeStateDesc)
		if out.TradeState == "SUCCESS" {
			printJSON(out)
			if autoRefund {
				refundOut, err := zwechatpay.Refund(ctx, &paySchema.WechatRefundInput{
					OutTradeNo:  outTradeNo,
					OutRefundNo: "REFUND_" + outTradeNo,
					Reason:      "联调自动退款",
					Refund:      out.Total,
					Total:       out.Total,
				})
				if err != nil {
					fmt.Printf("自动退款失败: %v\n", err)
				} else {
					fmt.Println("自动退款结果:")
					printJSON(refundOut)
				}
			}
			return
		}
	}
	fmt.Println("等待支付超时")
}

func required(v, name string) string {
	if v == "" {
		fatal(fmt.Errorf("必须提供 -%s", name))
	}
	return v
}

func printJSON(v any) {
	b, _ := json.MarshalIndent(v, "", "  ")
	fmt.Println(string(b))
}

func fatal(err error) {
	fmt.Fprintf(os.Stderr, "错误: %v\n", err)
	os.Exit(1)
}
