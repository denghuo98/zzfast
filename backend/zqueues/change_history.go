package zqueues

import (
	"context"
	"encoding/json"

	"github.com/denghuo98/zzfast/internal/model/entity"
	"github.com/denghuo98/zzfast/web/zqueue"
	"github.com/denghuo98/zzfast/zconsts"
	"github.com/denghuo98/zzfast/zservice"
)

func init() {
	zqueue.RegisterConsumer(ChangeHistory)
}

// ChangeHistory 数据变更历史
var ChangeHistory = &qChangeHistory{}

type qChangeHistory struct{}

// GetTopic 主题
func (q *qChangeHistory) GetTopic() string {
	return zconsts.QueueChangeHistoryTopic
}

// Handle 处理消息
func (q *qChangeHistory) Handle(ctx context.Context, mqMsg zqueue.MqMsg) (err error) {
	var rows []*entity.SysChangeHistory
	if err = json.Unmarshal(mqMsg.Body, &rows); err != nil {
		return err
	}
	return zservice.ChangeHistory().RealWrite(ctx, rows)
}
