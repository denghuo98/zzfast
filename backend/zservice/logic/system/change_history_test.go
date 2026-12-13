package system

import (
	"strings"
	"testing"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"

	"github.com/denghuo98/zzfast/internal/model/entity"
	systemSchema "github.com/denghuo98/zzfast/zschema/system"
	"github.com/denghuo98/zzfast/zschema/zform"

	_ "github.com/gogf/gf/contrib/drivers/sqlite/v2"
)

func setupChangeHistoryTestDB(t *testing.T) {
	t.Helper()
	gdb.SetConfig(gdb.Config{
		"default": gdb.ConfigGroup{
			gdb.ConfigNode{Link: "sqlite::@file(:memory:)?cache=shared"},
		},
	})
	ctx := gctx.New()
	_, err := g.DB().Exec(ctx, `
CREATE TABLE zz_sys_change_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT NOT NULL DEFAULT '',
  biz_type TEXT NOT NULL DEFAULT '',
  biz_id TEXT NOT NULL DEFAULT '',
  biz_title TEXT DEFAULT '',
  action TEXT NOT NULL DEFAULT '',
  diff TEXT,
  operator_id INTEGER DEFAULT 0,
  operator_name TEXT DEFAULT '',
  operator_real_name TEXT DEFAULT '',
  operator_avatar TEXT DEFAULT '',
  ip TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  request_id TEXT DEFAULT '',
  created_at TEXT
)`)
	if err != nil {
		t.Fatalf("create table: %v", err)
	}
}

func TestBuildRowsCreateUpdateAndActor(t *testing.T) {
	service := NewChangeHistory()
	ctx := gctx.New()

	rows, err := service.buildRows(ctx, &systemSchema.ChangeHistoryRecordBatchInput{
		Items: []*systemSchema.ChangeHistoryRecordInput{
			{
				BizType:  "admin_member",
				BizId:    "1",
				BizTitle: "alice",
				Action:   systemSchema.ChangeHistoryActionCreate,
				New:      map[string]any{"username": "alice", "status": 1},
				Actor:    &systemSchema.ChangeHistoryActor{Id: 9, Username: "job"},
			},
			{
				BizType: "admin_member",
				BizId:   "1",
				Action:  systemSchema.ChangeHistoryActionUpdate,
				Old:     map[string]any{"username": "alice"},
				New:     map[string]any{"username": "alice"},
			},
			{
				BizType: "admin_member",
				BizId:   "1",
				Action:  systemSchema.ChangeHistoryActionUpdate,
				Old:     map[string]any{"username": "alice"},
				New:     map[string]any{"username": "bob"},
			},
		},
	})
	if err != nil {
		t.Fatalf("buildRows: %v", err)
	}
	if len(rows) != 2 {
		t.Fatalf("expected 2 rows (create + changed update), got %d", len(rows))
	}
	if rows[0].OperatorId != 9 || rows[0].OperatorName != "job" {
		t.Fatalf("actor override not applied: %+v", rows[0])
	}
	if rows[0].BatchId == "" || rows[1].BatchId != rows[0].BatchId {
		t.Fatalf("batch id should be shared: %+v", rows)
	}
	if rows[1].Diff == nil || len(rows[1].Diff.Array()) != 1 {
		t.Fatalf("unexpected diff: %+v", rows[1].Diff)
	}
}

func TestRealWriteAndList(t *testing.T) {
	setupChangeHistoryTestDB(t)
	service := NewChangeHistory()
	ctx := gctx.New()

	rows := []*entity.SysChangeHistory{
		{
			BatchId:    "b1",
			BizType:    "admin_member",
			BizId:      "1",
			BizTitle:   "alice",
			Action:     "update",
			OperatorId: 7,
			CreatedAt:  gtime.Now(),
		},
		{
			BatchId:    "b2",
			BizType:    "admin_member",
			BizId:      "2",
			BizTitle:   "bob",
			Action:     "delete",
			OperatorId: 8,
			CreatedAt:  gtime.Now(),
		},
	}
	if err := service.RealWrite(ctx, rows); err != nil {
		t.Fatalf("RealWrite: %v", err)
	}

	out, total, err := service.List(ctx, &systemSchema.ChangeHistoryListInput{
		PageReq: zform.PageReq{Page: 1, PerPage: 10},
		BizType: "admin_member",
	})
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if total != 2 || len(out.List) != 2 {
		t.Fatalf("expected 2 rows, total=%d list=%d", total, len(out.List))
	}
	if out.List[0].BizId != "2" {
		t.Fatalf("expected descending order, got %+v", out.List[0])
	}
}

func TestBuildRowsTableDiff(t *testing.T) {
	service := NewChangeHistory()
	ctx := gctx.New()
	rows, err := service.buildRows(ctx, &systemSchema.ChangeHistoryRecordBatchInput{
		Items: []*systemSchema.ChangeHistoryRecordInput{
			{
				BizType: "order",
				BizId:   "1",
				Action:  systemSchema.ChangeHistoryActionUpdate,
				Old: map[string]any{"items": []any{
					map[string]any{"id": 1, "name": "李四", "age": 20},
					map[string]any{"id": 2, "name": "王五", "age": 30},
				}},
				New: map[string]any{"items": []any{
					map[string]any{"id": 1, "name": "李四11", "age": 21},
					map[string]any{"id": 3, "name": "张三", "age": 18},
				}},
			},
		},
	})
	if err != nil {
		t.Fatalf("buildRows: %v", err)
	}
	if len(rows) != 1 || rows[0].Diff == nil {
		t.Fatalf("unexpected rows: %+v", rows)
	}
	if diffText := rows[0].Diff.String(); !strings.Contains(diffText, `"kind":"table"`) {
		t.Fatalf("expected table kind, got %s", diffText)
	}
}
