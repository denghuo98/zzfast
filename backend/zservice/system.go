package zservice

import (
	"github.com/gogf/gf/v2/frame/g"

	"github.com/denghuo98/zzfast/internal/model/entity"
	systemSchema "github.com/denghuo98/zzfast/zschema/system"
	webSchema "github.com/denghuo98/zzfast/zschema/zweb"
)

type ISystemConfig interface {
	LoadConfig(ctx g.Ctx) (err error)
	GetSuperAdmin(ctx g.Ctx) (conf *webSchema.SuperAdminConfig, err error)
	GetAnonymousConfig(ctx g.Ctx) (conf *webSchema.AnonymousConfig, err error)
	GetRequestEncryptKey(ctx g.Ctx) (key []byte, err error)
	GetSmsConfig(ctx g.Ctx) (conf *webSchema.SmsConfig, err error)
	GetVerifyCodeConfig(ctx g.Ctx) (conf *webSchema.VerifyCodeConfig, err error)
	GetWechatPayConfig(ctx g.Ctx) (conf *webSchema.WechatPayConfig, err error)
}

type ISysLoginLog interface {
	Push(ctx g.Ctx, in *systemSchema.SysLoginLogPushInput) (err error)
	RealWrite(ctx g.Ctx, data entity.SysLoginLog) (err error)
	Delete(ctx g.Ctx, in *systemSchema.SysLoginLogDeleteInput) (err error)
	List(ctx g.Ctx, in *systemSchema.SysLoginLogListInput) (out *systemSchema.SysLoginLogListOutput, totalCount int, err error)
	Export(ctx g.Ctx, in *systemSchema.SysLoginLogExportInput) (filePath string, err error)
}

type IChangeHistory interface {
	Record(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordInput) (err error)
	RecordCreate(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordInput) (err error)
	RecordUpdate(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordInput) (err error)
	RecordDelete(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordInput) (err error)
	RecordBatch(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordBatchInput) (err error)
	RealWrite(ctx g.Ctx, rows []*entity.SysChangeHistory) (err error)
	List(ctx g.Ctx, in *systemSchema.ChangeHistoryListInput) (out *systemSchema.ChangeHistoryListOutput, totalCount int, err error)
}

var (
	localSystemConfig  ISystemConfig
	localSysLoginLog   ISysLoginLog
	localChangeHistory IChangeHistory
)

func SystemConfig() ISystemConfig {
	if localSystemConfig == nil {
		panic("SystemConfig is not initialized, please register it first")
	}
	return localSystemConfig
}

func RegisterSystemConfig(i ISystemConfig) {
	localSystemConfig = i
}

func SysLoginLog() ISysLoginLog {
	if localSysLoginLog == nil {
		panic("SysLoginLog is not initialized, please register it first")
	}
	return localSysLoginLog
}

func RegisterSysLoginLog(i ISysLoginLog) {
	localSysLoginLog = i
}

func ChangeHistory() IChangeHistory {
	if localChangeHistory == nil {
		panic("ChangeHistory is not initialized, please register it first")
	}
	return localChangeHistory
}

// HasChangeHistory reports whether the change history service is registered.
func HasChangeHistory() bool {
	return localChangeHistory != nil
}

func RegisterChangeHistory(i IChangeHistory) {
	localChangeHistory = i
}
