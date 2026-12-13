# 数据变更历史

## 简介

数据变更历史用于记录业务数据的创建、修改、删除，并保存字段级差异、操作人、操作时间、IP、UA 和请求 ID。前端通过 `MChangeHistory` 抽屉按批次展示变更时间线和字段对比。

与「操作日志」的区别：

- 操作日志（请求维度）：记录一次 HTTP 请求的参数、耗时、状态码。
- 变更历史（数据维度）：记录某条业务数据从旧值到新值的变化，支持按业务类型 / 业务 ID 查询。

## 表结构

逻辑表名 `sys_change_history`，实际落库为 `zz_sys_change_history`（受数据库前缀配置控制）。

| 字段 | 说明 |
| --- | --- |
| `batch_id` | 批次 ID，一次批量操作共享一个 |
| `biz_type` | 业务类型，如 `admin_member` |
| `biz_id` | 业务 ID |
| `biz_title` | 业务标题快照，如用户名 |
| `action` | `create` / `update` / `delete` |
| `diff` | 字段级差异 JSON 数组 |
| `operator_id` / `operator_name` / `operator_real_name` / `operator_avatar` | 操作人快照 |
| `ip` / `user_agent` / `request_id` | 请求信息 |
| `created_at` | 操作时间 |

索引：`(biz_type, biz_id, created_at)`、`batch_id`、`created_at`、`operator_id`。

`diff` 结构：

```json
[
  {
    "path": "profile.name",
    "label": "姓名",
    "type": "change",
    "old": "张三",
    "new": "李四"
  }
]
```

`type` 为 `add` / `delete` / `change`。

### 明细表 diff

数组字段会自动识别成表格，而不是展开成零散字段或 JSON：

```json
{
  "path": "detailList",
  "label": "明细",
  "type": "change",
  "kind": "table",
  "table": {
    "columns": [
      { "key": "name", "label": "姓名" },
      { "key": "age", "label": "年龄" }
    ],
    "rows": [
      {
        "index": 1,
        "key": "1",
        "type": "change",
        "cells": {
          "name": { "type": "change", "old": "李四", "new": "李四11" },
          "age": { "type": "change", "old": 20, "new": 21 }
        }
      }
    ]
  }
}
```

- 行类型：`add` / `delete` / `change`
- 默认按 `id` / `uid` / `_id` / `key` / `code` 匹配行，没有可用字段时按下标
- 可以通过 `RowKeys` 指定匹配字段，或通过 `HideColumns` 隐藏列
- `id` / `uid` / `_id` 作为行匹配字段时默认不作为表格列展示
- 原始值数组（标签、多选）使用 `kind: "list"`，包含 `added` / `removed`

## 写入方式

业务代码在**事务提交成功后**显式调用，历史写入失败不会阻断主业务。

```go
import (
    systemSchema "github.com/denghuo98/zzfast/zschema/system"
    "github.com/denghuo98/zzfast/zservice"
)

// 修改
err := zservice.ChangeHistory().RecordUpdate(ctx, &systemSchema.ChangeHistoryRecordInput{
    BizType:  "admin_member",
    BizId:    gconv.String(in.Id),
    BizTitle: "张三(zhangsan)",
    Old:      oldMember,
    New:      newMember,
})

// 新增 / 删除
_ = zservice.ChangeHistory().RecordCreate(ctx, &systemSchema.ChangeHistoryRecordInput{...})
_ = zservice.ChangeHistory().RecordDelete(ctx, &systemSchema.ChangeHistoryRecordInput{...})

// 批量（同一批次共享 batch_id）
_ = zservice.ChangeHistory().RecordBatch(ctx, &systemSchema.ChangeHistoryRecordBatchInput{
    Items: []*systemSchema.ChangeHistoryRecordInput{...},
})
```

批量场景建议直接传入 `Old` / `New` 快照，服务内部完成字段比较；`create` 会把所有字段记为 `add`，`delete` 会把所有字段记为 `delete`。

### 后台任务 / 队列

没有登录上下文时，可以通过 `Actor` 显式指定操作人：

```go
Actor: &systemSchema.ChangeHistoryActor{
    Id:       0,
    Username: "system",
    RealName: "系统任务",
}
```

## 异步落库

写入通过内置队列 `change_history` 异步落库：

- 一次 `RecordBatch` 最多推送 500 条记录，消费者批量 INSERT；
- 队列不可用或推送失败时自动降级为直接落库；
- 队列消费失败会记录错误日志（当前磁盘队列没有重试 / 死信机制）。

## 查询接口

`GET /admin/change-history/list`

| 参数 | 说明 |
| --- | --- |
| `bizType` / `bizId` | 按业务对象过滤 |
| `batchId` | 按批次过滤 |
| `action` | `create` / `update` / `delete` |
| `operatorId` | 操作人 |
| `startTime` / `endTime` | 时间范围 |
| `page` / `pageSize` | 分页 |

响应沿用 `zform.PageRes`：`list / totalCount / page / pageSize / pageCount`。`diff` 直接返回数组。

权限通过菜单 `permissions` 字段配置接口路径（如 `/admin/change-history/list`），由 Casbin 在启动时生成策略。

## 默认规则

- 忽略字段：`updated_at`、`updatedAt`、`update_time`、`updateTime`
- 脱敏字段：`password`、`password_hash`、`passwordHash`、`salt`、`password_reset_token`、`passwordResetToken`、`token`、`access_token`、`accessToken`、`refresh_token`、`refreshToken`、`secret`
- 字段标签：调用方 `Labels` > struct 的 `description` / `dc` tag > 字段名
- 数组按下标比较；最大递归深度 5；单值最长 2000 字符；单条 diff 最大 64 KiB

## 当前限制

- 不记录字段级回滚，只记录变更。
- 数组按索引比较，不识别元素移动；按主键匹配数组项尚未实现。
- 不自动归档，保留策略后续补充。
