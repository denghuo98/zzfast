// ==========================================================================
// Code generated and maintained by GoFrame CLI tool. DO NOT EDIT.
// ==========================================================================

package internal

import (
	"context"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

// SysChangeHistoryDao is the data access object for the table zz_sys_change_history.
type SysChangeHistoryDao struct {
	table    string                  // table is the underlying table name of the DAO.
	group    string                  // group is the database configuration group name of the current DAO.
	columns  SysChangeHistoryColumns // columns contains all the column names of Table for convenient usage.
	handlers []gdb.ModelHandler      // handlers for customized model modification.
}

// SysChangeHistoryColumns defines and stores column names for the table zz_sys_change_history.
type SysChangeHistoryColumns struct {
	Id               string // 历史ID
	BatchId          string // 批次ID
	BizType          string // 业务类型
	BizId            string // 业务ID
	BizTitle         string // 业务标题
	Action           string // 操作类型
	Diff             string // 数据变更差异
	OperatorId       string // 操作人ID
	OperatorName     string // 操作人账号
	OperatorRealName string // 操作人姓名
	OperatorAvatar   string // 操作人头像
	Ip               string // 客户端IP
	UserAgent        string // UA信息
	RequestId        string // 请求ID
	CreatedAt        string // 创建时间
}

// sysChangeHistoryColumns holds the columns for the table zz_sys_change_history.
var sysChangeHistoryColumns = SysChangeHistoryColumns{
	Id:               "id",
	BatchId:          "batch_id",
	BizType:          "biz_type",
	BizId:            "biz_id",
	BizTitle:         "biz_title",
	Action:           "action",
	Diff:             "diff",
	OperatorId:       "operator_id",
	OperatorName:     "operator_name",
	OperatorRealName: "operator_real_name",
	OperatorAvatar:   "operator_avatar",
	Ip:               "ip",
	UserAgent:        "user_agent",
	RequestId:        "request_id",
	CreatedAt:        "created_at",
}

// NewSysChangeHistoryDao creates and returns a new DAO object for table data access.
func NewSysChangeHistoryDao(handlers ...gdb.ModelHandler) *SysChangeHistoryDao {
	return &SysChangeHistoryDao{
		group:    "default",
		table:    "zz_sys_change_history",
		columns:  sysChangeHistoryColumns,
		handlers: handlers,
	}
}

// DB retrieves and returns the underlying raw database management object of the current DAO.
func (dao *SysChangeHistoryDao) DB() gdb.DB {
	return g.DB(dao.group)
}

// Table returns the table name of the current DAO.
func (dao *SysChangeHistoryDao) Table() string {
	return dao.table
}

// Columns returns all column names of the current DAO.
func (dao *SysChangeHistoryDao) Columns() SysChangeHistoryColumns {
	return dao.columns
}

// Group returns the database configuration group name of the current DAO.
func (dao *SysChangeHistoryDao) Group() string {
	return dao.group
}

// Ctx creates and returns a Model for the current DAO. It automatically sets the context for the current operation.
func (dao *SysChangeHistoryDao) Ctx(ctx context.Context) *gdb.Model {
	model := dao.DB().Model(dao.table)
	for _, handler := range dao.handlers {
		model = handler(model)
	}
	return model.Safe().Ctx(ctx)
}

// Transaction wraps the transaction logic using function f.
// It rolls back the transaction and returns the error if function f returns a non-nil error.
// It commits the transaction and returns nil if function f returns nil.
//
// Note: Do not commit or roll back the transaction in function f,
// as it is automatically handled by this function.
func (dao *SysChangeHistoryDao) Transaction(ctx context.Context, f func(ctx context.Context, tx gdb.TX) error) (err error) {
	return dao.Ctx(ctx).Transaction(ctx, f)
}
