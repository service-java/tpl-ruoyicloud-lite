# tpl-vue3-admin-ruoyicloud

若依微服务前端（Vue 3 + Element Plus + Vite），来自 RuoYi-Cloud-Vue3 3.6.9（commit `014b83f`），在本工作区里作为根级 `tpl-*` 包维护。

## 开发

在仓库根目录安装依赖并启动（pnpm workspace 统一锁）：

```sh
pnpm install
pnpm dev
```

也可以在本目录单独执行：

```sh
pnpm dev          # vite，端口 80，/dev-api 代理到 http://localhost:8080
pnpm build:prod   # 生产构建到 dist/
pnpm build:stage  # staging 构建
pnpm preview
```

## 约定

- 包名：`@boom/tpl-vue3-admin-ruoyicloud`
- 后端网关默认 `http://localhost:8080`，生产环境走 `/prod-api`
- 目录结构、路由、权限、组件用法保持上游原样，不在拆包时改动业务代码
- 后端模块清单与启动顺序见仓库根目录 `README.md`
