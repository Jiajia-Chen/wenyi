# 问易 WENYI · 独立部署版（含 X 分享）

此目录可直接交给朋友改版。静态前端位于 `public/`，Node 服务提供 `/api/reading`；没有数据库，没有外部 npm 运行依赖。需要同时支持前端与后端的主机，不能仅上传到静态网页空间就获得 AI 功能。

## 1. 本地运行

安装 Node.js 24（至少 24.10），在本目录打开终端：

```sh
cp .env.example .env
npm start
```

Windows 可手动复制 `.env.example` 为 `.env`，再运行 `npm start`。浏览器打开 **http://localhost:3000**。无需执行 `npm install` 或构建。没有密钥时，页面、3D、起卦和基本卦义可以查看，AI 接口会返回未配置提示。

启动命令使用 Node 的环境文件加载参数，详见 [Node 命令行文档](https://nodejs.org/api/cli.html#--env-file-if-existsfile)。不要双击 `index.html` 用 file:// 预览，因为它使用 ES modules 和 API。

## 2. 配置 AI

在本地 `.env` 或托管平台的服务端环境变量中填写：

```dotenv
DEEPSEEK_API_KEY=在服务端填写自己的密钥
DEEPSEEK_MODEL=deepseek-chat
DEEPSEEK_API_BASE=https://api.deepseek.com
```

原确认版使用 `gpt-6-luna`、reasoning `none`，输出上限 2600 tokens；该模型标识不保证对其他账户开放。所选模型必须兼容 Responses API 和 JSON Schema 结构化输出。根据模型支持设置 reasoning；填 `omit` 可以完全不发送 reasoning 字段。换模型会影响文风、费用和响应时间，需要上线前实际试读。不会自动切换模型或自动重试产生额外调用。

密钥只由 `server.mjs` 读取，不会送到浏览器。不要把 `.env` 上传 Git 仓库，也不要设置为公开的前端变量。提交的问题会发送给 OpenAI 生成解读；请求设置 `store:false`，本服务不保存问题或解读数据库，也不记录正文日志。这不代表第三方平台完全没有日志或留存政策。

## 3. 更换域名并部署

网站内部使用同源相对路径 `/api/reading`，分享链接使用当前页面地址，不需要在前端逐项替换原域名。将整个服务部署在新域名的根路径，例如 `https://wenyi.example.com/`，不要放在 `/wenyi/` 子目录。

### 已有 Node 托管平台

1. 上传本目录作为项目根目录；启动命令为 `npm start`，不需要构建。
2. 绑定自己的域名，并按平台给出的 DNS 记录设置解析、启用 HTTPS。
3. 配置 `HOST=0.0.0.0`、平台指定的 `PORT`、`NODE_ENV=production`、`PUBLIC_ORIGIN=https://你的域名`，以及上面的 AI 变量。
4. 域名只填协议和主机，不带路径。选一个主域名，其他域名跳转到它；否则浏览器的同源校验会拒绝不同域名发来的 AI 请求。
5. 默认按与服务直连的 IP 限流。若平台有反向代理，需根据平台实际网络配置 `TRUSTED_PROXY_IPS`，并由该可信代理覆盖 `X-Real-IP`。不配置时可能多个访客共用同一限额，但不会盲信访客伪造的 IP。

### 自己的 Linux 服务器 + Caddy

1. 将新域名 A/AAAA 记录指向服务器。保证 80/443 可从公网到达，Node 的 3000 端口仅本机使用。
2. 在 `.env` 中设 `HOST=127.0.0.1`、`PORT=3000`、`NODE_ENV=production`、`PUBLIC_ORIGIN=https://你的域名`。
3. 对于本机直接运行的 Caddy，设 `TRUSTED_PROXY_IPS=127.0.0.1,::1,::ffff:127.0.0.1`。提供的配置会覆盖 `X-Real-IP`。若前面还有 CDN，需重新核实代理链，不要原样信任访客自报的地址。
4. 用系统服务管理器保持 `npm start` 进程运行并设置重启。复制 `Caddyfile.example` 为 Caddyfile，替换域名，让 Caddy 加载该配置。
5. Caddy 可根据域名自动配置 HTTPS；参见 [HTTPS 快速指南](https://caddyserver.com/docs/quick-starts/https) 与 [反向代理配置](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)。

也提供 Dockerfile，镜像不包含密钥：

```sh
docker build -t wenyi .
docker run -d --name wenyi --restart unless-stopped --env-file .env -e HOST=0.0.0.0 -e NODE_ENV=production -p 127.0.0.1:3000:3000 wenyi
```

容器部署前同样要在 `.env` 中设置 HTTPS 的 `PUBLIC_ORIGIN`。Docker 网络下代理来源地址可能不是 loopback；按实际地址配置，不能直接照搬本机 Caddy 的信任列表。本次交接未执行 Docker 构建或为新域名签发证书。

## 4. 公开使用的调用限制

独立版是匿名公开入口，没有 Sites 登录。保留每 IP 每分钟最多 8 次的原限流，并增加：`AI_DAILY_LIMIT=100`（整个服务每天最多发起 100 次上游请求，按 UTC 日期）、`AI_MAX_CONCURRENT=2`（最多两个上游请求并行）。达到限制时不继续向 OpenAI 发请求。

这些是单进程内存计数，重启清零，多实例不共享；上游失败也计入当日次数。它们不是账户美元额度硬上限。公开服务应按预计流量调整；多实例上线需改为共享计数，并按自己的 API 账户设置核对计费和使用情况。匿名限流不能替代完整的防滥用系统。

## 5. 修改位置

| 需求 | 文件 |
| --- | --- |
| 首页结构、入口 | public/index.html |
| 颜色、布局 | public/style.css 及其余 CSS |
| 观象仪、钱币、竹筒 | public/instrument.js、rituals.js、ritual-visuals.js、assets/ritual/ |
| 字体 | public/assets/，保留随附 OFL 许可 |
| 中文卦义、英文内容 | public/data.js、english.js、i18n.js |
| AI 单段双语文风、长度 | server/reading.mjs 中 instructions、MAX_OUTPUT_TOKENS |
| 卦象与梦境关联材料 | server/symbol-context.mjs |
| AI 状态、结果显示 | public/ai-reading.js、ai-reading.css |
| 路由、部署、调用限额 | server.mjs、.env / 平台变量 |

Three.js 已放在 `public/vendor/`，随包包含许可；字体许可也随素材保留。`ASSET-PROMPTS.md` 记录生成素材的说明。自定义项目代码没有新增开源授权，朋友接手不等于取得第三方素材以外的任意再授权。

## 6. 测试与上线确认

```sh
npm test
```

测试使用模拟 AI 返回，不会消耗 OpenAI 额度。覆盖 64 卦与三钱法、双语文本、解读参数、静态文件、服务端同源校验与调用限制。

朋友实际上线后需在新域名核对：桌面与手机首页、字体及所有 3D 素材、1–64 编号查询、钱币与竹筒入口、分享链接、一条真实中英 AI 解读。密钥及模型连通性、DNS、TLS 和托管平台配置，需要在朋友的环境里完成验证。


## X 分享功能

首页分享选中卦象，结果页分享当前卦象。包含 65 张横版链接预览图和 65 张竖版中英双语卡片，每张列出卦意及公开简读，支持打开 X 发布框、下载 PNG 和复制链接。新域名的 `/share?gua=38` 会在服务端输出对应标题与配图元数据，不包含访客的问题和私人解读。更换域名后无需重做图片。

分享链接及 PNG 需要公开且无需登录，X 才能抓取；X 的最终预览和缓存不由本站保证。网站仍由你决定何时公开。详见 SHARING.md。


最新分享样式为竖版文化签：`public/assets/share/portrait/` 存放 1080×2160 PNG，`scripts/generate-portrait-cards.py` 可重新生成。原横图用于链接预览；完整竖图请在 X 手动附图。无须将用户问题或私人 AI 解读上传到 X。

当前竖版为暖灰墨色、旧金祥云、小篆卦序与旧绢六爻。字体许可除 OFL 外，还包含崇羲篆體的 CC BY-ND 署名要求，详见 `public/assets/Chongxi-Seal-Credits.txt`；原字体仅用于生成图片，部署无需重新生成。
# wenyi
