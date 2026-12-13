package system

import (
	"github.com/gogf/gf/v2/encoding/gjson"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/util/guid"

	"github.com/denghuo98/zzfast/internal/dao"
	"github.com/denghuo98/zzfast/internal/model/entity"
	"github.com/denghuo98/zzfast/web/zcontext"
	"github.com/denghuo98/zzfast/web/zdiff"
	"github.com/denghuo98/zzfast/web/zlocation"
	"github.com/denghuo98/zzfast/web/zqueue"
	"github.com/denghuo98/zzfast/zconsts"
	systemSchema "github.com/denghuo98/zzfast/zschema/system"
	"github.com/denghuo98/zzfast/zservice"
)

const (
	changeHistoryQueueBatchSize = 500
	changeHistoryWriteBatchSize = 50
)

func init() {
	zservice.RegisterChangeHistory(NewChangeHistory())
}

type sChangeHistory struct{}

// NewChangeHistory creates the default change history service.
func NewChangeHistory() *sChangeHistory {
	return &sChangeHistory{}
}

// Record persists one record change.
func (s *sChangeHistory) Record(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordInput) error {
	if in == nil {
		return gerror.New("变更记录不能为空")
	}
	return s.RecordBatch(ctx, &systemSchema.ChangeHistoryRecordBatchInput{
		Items:   []*systemSchema.ChangeHistoryRecordInput{in},
		BatchId: in.BatchId,
	})
}

// RecordCreate records a create operation.
func (s *sChangeHistory) RecordCreate(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordInput) error {
	in.Action = systemSchema.ChangeHistoryActionCreate
	return s.Record(ctx, in)
}

// RecordUpdate records an update operation.
func (s *sChangeHistory) RecordUpdate(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordInput) error {
	in.Action = systemSchema.ChangeHistoryActionUpdate
	return s.Record(ctx, in)
}

// RecordDelete records a delete operation.
func (s *sChangeHistory) RecordDelete(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordInput) error {
	in.Action = systemSchema.ChangeHistoryActionDelete
	return s.Record(ctx, in)
}

// RecordBatch persists multiple record changes that share one batch id.
func (s *sChangeHistory) RecordBatch(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordBatchInput) error {
	rows, err := s.buildRows(ctx, in)
	if err != nil {
		return err
	}
	if len(rows) == 0 {
		return nil
	}

	for start := 0; start < len(rows); start += changeHistoryQueueBatchSize {
		end := start + changeHistoryQueueBatchSize
		if end > len(rows) {
			end = len(rows)
		}
		chunk := rows[start:end]
		if pushErr := zqueue.Push(zconsts.QueueChangeHistoryTopic, chunk); pushErr != nil {
			g.Log().Warningf(ctx, "push change history to queue failed: %v", pushErr)
			if writeErr := s.RealWrite(ctx, chunk); writeErr != nil {
				g.Log().Errorf(ctx, "write change history failed: %v", writeErr)
			}
		}
	}
	return nil
}

// RealWrite writes change history rows directly to the database. It is called
// by the queue consumer, and as a fallback when the queue is unavailable.
func (s *sChangeHistory) RealWrite(ctx g.Ctx, rows []*entity.SysChangeHistory) error {
	if len(rows) == 0 {
		return nil
	}
	for start := 0; start < len(rows); start += changeHistoryWriteBatchSize {
		end := start + changeHistoryWriteBatchSize
		if end > len(rows) {
			end = len(rows)
		}
		chunk := rows[start:end]
		data := make([]g.Map, 0, len(chunk))
		for _, row := range chunk {
			data = append(data, g.Map{
				"batch_id":           row.BatchId,
				"biz_type":           row.BizType,
				"biz_id":             row.BizId,
				"biz_title":          row.BizTitle,
				"action":             row.Action,
				"diff":               row.Diff,
				"operator_id":        row.OperatorId,
				"operator_name":      row.OperatorName,
				"operator_real_name": row.OperatorRealName,
				"operator_avatar":    row.OperatorAvatar,
				"ip":                 row.Ip,
				"user_agent":         row.UserAgent,
				"request_id":         row.RequestId,
				"created_at":         row.CreatedAt,
			})
		}
		if _, err := dao.SysChangeHistory.Ctx(ctx).Data(data).Insert(); err != nil {
			return gerror.Wrap(err, zconsts.ErrorORM)
		}
	}
	return nil
}

// List returns change history with filters and pagination.
func (s *sChangeHistory) List(ctx g.Ctx, in *systemSchema.ChangeHistoryListInput) (out *systemSchema.ChangeHistoryListOutput, totalCount int, err error) {
	var (
		m    = dao.SysChangeHistory.Ctx(ctx)
		cols = dao.SysChangeHistory.Columns()
	)

	if in.BizType != "" {
		m = m.Where(cols.BizType, in.BizType)
	}
	if in.BizId != "" {
		m = m.Where(cols.BizId, in.BizId)
	}
	if in.BatchId != "" {
		m = m.Where(cols.BatchId, in.BatchId)
	}
	if in.Action != "" {
		m = m.Where(cols.Action, in.Action)
	}
	if in.OperatorId > 0 {
		m = m.Where(cols.OperatorId, in.OperatorId)
	}
	if in.StartTime != "" {
		if start, parseErr := gtime.StrToTime(in.StartTime); parseErr == nil && start != nil {
			m = m.WhereGTE(cols.CreatedAt, start)
		}
	}
	if in.EndTime != "" {
		if end, parseErr := gtime.StrToTime(in.EndTime); parseErr == nil && end != nil {
			m = m.WhereLTE(cols.CreatedAt, end)
		}
	}

	totalCount, err = m.Count()
	if err != nil {
		return nil, 0, gerror.Wrap(err, zconsts.ErrorORM)
	}

	out = &systemSchema.ChangeHistoryListOutput{
		List: make([]*entity.SysChangeHistory, 0),
	}
	if totalCount == 0 {
		return out, 0, nil
	}

	if err = m.Page(in.Page, in.PerPage).OrderDesc(cols.Id).Scan(&out.List); err != nil {
		return nil, 0, gerror.Wrap(err, zconsts.ErrorORM)
	}
	return out, totalCount, nil
}

func (s *sChangeHistory) buildRows(ctx g.Ctx, in *systemSchema.ChangeHistoryRecordBatchInput) ([]*entity.SysChangeHistory, error) {
	if in == nil || len(in.Items) == 0 {
		return nil, nil
	}
	batchId := in.BatchId
	if batchId == "" {
		batchId = guid.S()
	}

	operatorId, operatorName, operatorRealName, operatorAvatar := resolveOperator(ctx, nil)
	ip, userAgent := resolveRequestInfo(ctx)
	requestId := gctx.CtxId(ctx)

	rows := make([]*entity.SysChangeHistory, 0, len(in.Items))
	for _, item := range in.Items {
		if item == nil {
			continue
		}
		if item.BizType == "" {
			return nil, gerror.New("业务类型不能为空")
		}
		if item.BizId == "" {
			return nil, gerror.New("业务ID不能为空")
		}

		action := item.Action
		if action == "" {
			action = systemSchema.ChangeHistoryActionUpdate
		}

		opts := zdiff.Options{
			Labels:       item.Labels,
			IgnoreFields: item.IgnoreFields,
			MaskFields:   item.MaskFields,
			RowKeys:      item.RowKeys,
			HideColumns:  item.HideColumns,
		}
		var changes []zdiff.FieldChange
		switch action {
		case systemSchema.ChangeHistoryActionCreate:
			changes = zdiff.DiffAll(item.New, zdiff.Add, opts)
		case systemSchema.ChangeHistoryActionDelete:
			changes = zdiff.DiffAll(item.Old, zdiff.Delete, opts)
		case systemSchema.ChangeHistoryActionUpdate:
			changes = zdiff.Diff(item.Old, item.New, opts)
			if len(changes) == 0 {
				continue
			}
		default:
			return nil, gerror.Newf("不支持的变更类型: %s", action)
		}

		itemBatchId := item.BatchId
		if itemBatchId == "" {
			itemBatchId = batchId
		}
		itemOperatorId, itemOperatorName, itemOperatorRealName, itemOperatorAvatar := operatorId, operatorName, operatorRealName, operatorAvatar
		if item.Actor != nil {
			itemOperatorId = item.Actor.Id
			itemOperatorName = item.Actor.Username
			itemOperatorRealName = item.Actor.RealName
			itemOperatorAvatar = item.Actor.Avatar
		}

		rows = append(rows, &entity.SysChangeHistory{
			BatchId:          itemBatchId,
			BizType:          item.BizType,
			BizId:            item.BizId,
			BizTitle:         item.BizTitle,
			Action:           string(action),
			Diff:             gjson.New(changes),
			OperatorId:       itemOperatorId,
			OperatorName:     itemOperatorName,
			OperatorRealName: itemOperatorRealName,
			OperatorAvatar:   itemOperatorAvatar,
			Ip:               ip,
			UserAgent:        userAgent,
			RequestId:        requestId,
			CreatedAt:        gtime.Now(),
		})
	}
	return rows, nil
}

func resolveOperator(ctx g.Ctx, actor *systemSchema.ChangeHistoryActor) (id int64, username, realName, avatar string) {
	if actor != nil {
		return actor.Id, actor.Username, actor.RealName, actor.Avatar
	}
	user := zcontext.GetUser(ctx)
	if user == nil {
		return 0, "", "", ""
	}
	return user.Id, user.Username, user.RealName, user.Avatar
}

func resolveRequestInfo(ctx g.Ctx) (ip, userAgent string) {
	r := g.RequestFromCtx(ctx)
	if r == nil {
		return "", ""
	}
	return zlocation.GetClientIp(r), r.UserAgent()
}
