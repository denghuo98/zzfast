---
seo:
  title: ZZFast 文档
  description: 基于 GoFrame v2 的 Go Web 后端框架 + Nuxt 4 管理后台前端
---

::u-page-hero
#title
ZZFast

#description
简洁高效的 Go Web 开发框架，基于 GoFrame v2，配合 Nuxt 4 管理后台前端。内置 RBAC 权限控制（Casbin）、JWT 认证、消息队列、缓存和结构化日志。

#links
  :::u-button
  ---
  color: neutral
  size: xl
  to: /getting-started/introduction
  trailing-icon: i-lucide-arrow-right
  ---
  快速开始
  :::

  :::u-button
  ---
  color: neutral
  icon: i-simple-icons-github
  size: xl
  to: https://github.com/denghuo98/zzfast
  target: _blank
  variant: outline
  ---
  GitHub
  :::
::

::u-page-section
#title
你可以用它做什么

#features
  :::u-page-feature
  ---
  icon: i-lucide-server
  to: /backend/getting-started/installation
  ---
  #title
  搭建后端服务

  #description
  使用 GoFrame v2 快速创建带 RBAC 权限管理的 Go Web 应用
  :::

  :::u-page-feature
  ---
  icon: i-lucide-layout-dashboard
  to: /frontend/getting-started/introduction
  ---
  #title
  构建管理后台

  #description
  基于 Nuxt 4 + Nuxt UI 4 的 admin-layer，快速生成管理界面
  :::

  :::u-page-feature
  ---
  icon: i-lucide-database
  to: /backend/guide/database
  ---
  #title
  管理数据库

  #description
  内置迁移工具和通用查询，支持 Redis 和文件缓存
  :::

  :::u-page-feature
  ---
  icon: i-lucide-key-round
  to: /backend/guide/authentication
  ---
  #title
  处理认证授权

  #description
  JWT 认证 + Casbin RBAC，细粒度权限控制开箱即用
  :::
::
