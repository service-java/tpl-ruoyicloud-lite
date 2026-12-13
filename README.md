# tpl-ruoyicloud-lite

RuoYi-Cloud 3.6.9 微服务模板，由 `ruoyi-boom` 拆出的独立仓。目录平铺，模块名 = Maven `artifactId`，与源仓一致。

## 构成

- 聚合：`pom.xml`（JDK 17）
- 后端模块 17 个，见各目录
- 前端：`tpl-vue3-admin-ruoyicloud`（保留原目录名与 `@boom/tpl-vue3-admin-ruoyicloud` 包名）
- 建库脚本：`sql/`；启动脚本：`bin/`

## 依赖

- 库：ry-cloud（业务）、ry-config（Nacos 配置）
- 中间件：MySQL / Redis / Nacos 3
- 端口：gateway 10010、auth 10002、monitor 10001、system 10003、gen 10004、job 10005、file 10006

## 构建

```bash
export JAVA_HOME=<JDK 17 路径>
mvn -f pom.xml clean package -DskipTests -B
```

## 起服务

1. 起 MySQL / Redis / Nacos，按 `sql/` 顺序建库导表（`ry_config` 类脚本要先建 Nacos 的 `config_info` 表）。
2. 注入环境变量：`set -a; . env/dev.env; set +a`（模板见 `env/.env.example`，真实值不进库）。
3. 启动顺序：srv-jdk17-boot4-ruoyicloud-system（10003） → srv-jdk17-boot4-ruoyicloud-auth（10002） → srv-jdk17-boot4-ruoyicloud-gateway（10010） → srv-jdk17-boot4-ruoyicloud-gen / -job / -file / -monitor（按需）。

## 前端

```bash
pnpm install
pnpm -C tpl-vue3-admin-ruoyicloud dev
```

代理目标见 `tpl-vue3-admin-ruoyicloud/vite.config.*`。

## 安全约定

仓库里只有占位值：口令统一 `admin123456`，地址统一 `127.0.0.1` / `localhost`。真实口令放本机 `env/*.env`（已 gitignore）。提交前跑：

```bash
node scripts/audit.mjs .
```

## 来源

源仓 `service-java/ruoyi-boom`；本仓由 `.agents/skills/tpl-repo` 导出，重新同步仍走该技能，不手工改目录名。
