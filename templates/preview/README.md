# @zzfast/admin-layer-preview

组件实时预览工程，供 Docus 文档站通过 iframe 嵌入。

## 使用

```bash
cd templates/preview
pnpm install
pnpm dev
```

预览应用运行在 `http://localhost:8040`。

预览路由：`/preview/:component`（如 `/preview/m-table`、`/preview/m-form`）

Mock 数据：MSW 拦截 `/admin/*` 请求，通过 `NUXT_PUBLIC_USE_MOCK=false` 关闭。
