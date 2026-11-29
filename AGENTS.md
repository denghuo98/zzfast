# AGENTS.md

本文件为编码代理提供仓库级指导，适用于所有子目录。子目录中的 `AGENTS.md` 优先于本文件。

## 项目结构

- `backend/` — GoFrame v2 后端框架，入口命令、服务层、DAO、队列、缓存等。
- `layers/admin-layer/` — Nuxt 4 管理后台前端层，含企业级组件、布局、权限守卫。
- `templates/preview/` — 组件实时预览应用，供文档站通过 iframe 嵌入。
- `docs/` — Docus 文档站点，描述框架前后端各组件用法。

## 常用命令

```bash
# 后端
go run examples/basic/main.go          # 运行所有服务
go test ./...                          # 运行所有测试

# 前端（admin-layer）
pnpm --dir layers/admin-layer dev      # 开发服务器

# 组件预览
pnpm --dir templates/preview dev       # 预览应用 localhost:8040

# 文档站
pnpm --dir docs dev                    # 文档站 localhost:3000
pnpm --dir docs generate               # 静态构建
```

## 可用技能

项目级技能安装在 `.agents/skills/`，同时复制到 `.claude/skills/`：

- `nuxt-ui` — Nuxt UI v4 组件库开发指导（125+ Vue 组件、Tailwind 主题定制、表单、布局）。
- `goframe-v2` — GoFrame v2 开发指导（API/控制器/服务、ORM/DAO、CLI 代码生成、HTTP/gRPC 服务）。

## 代码规范

- Go：接口以 `I` 前缀命名；错误用 `gerror.Wrap` 包装；导出函数必须有以名称开头的注释。
- Vue/Nuxt：使用 `<script setup lang="ts">`；组件放在对应 layer 的 `app/components/` 下。
- 文档提交规范：`<type>(<scope>): <subject>`，type 为 `feat`、`fix`、`docs`、`style`、`refactor`、`test`、`chore`。
- 不要提交 `node_modules/`、`.data/`、`tmp/`、`.output/` 等生成物。

## 工作流程

- 新功能开发：先更新文档，再实现，最后由子代理 review 验收。
- 组件文档：遵循 `简介 → Usage → 场景 → Examples → API → Theme` 结构。
- 文档中的实时预览：通过 `::component-preview` 嵌入，预览应用使用 MSW mock 数据。
