# Netlify 部署

本目录可直接作为 Netlify 项目根目录。网页、样式、字体和图片仍使用原来的 `public/` 文件，未改动界面；两个 Netlify Functions 复用原 AI 解读与分享元信息逻辑。

## 部署步骤

1. 将本目录推送到 Git 仓库，在 Netlify 选择该仓库并将 Base directory 留空（若仓库根目录就是本目录）。
2. Build command 留空，Publish directory 填 `public`，Functions directory 填 `netlify/functions`。仓库根目录已有 `netlify.toml` 时会自动读取这些配置。
3. 在 Site configuration → Environment variables 设置 `DEEPSEEK_API_KEY`、`DEEPSEEK_MODEL=deepseek-chat`；`DEEPSEEK_API_BASE` 默认是 `https://api.deepseek.com`。密钥只设置为服务端变量，勿使用前端公开前缀。
4. Deploy。部署后检查首页、卦象交互、`/share?gua=38` 社交预览，以及一条真实 AI 请求。

也可用 Netlify CLI：在此目录运行 `npx netlify-cli deploy --build --prod`。首次使用需先登录并关联 Netlify Site。

## 保留行为与运行限制

- `/api/reading` 被重写到 Netlify Function；函数继续调用原 `server/reading.mjs`，请求校验、提示词及响应结构沿用现有实现。
- `/share` 被重写到函数，按访问 URL 动态生成分享页元信息，静态的 `/share` 回退不会遮住函数。
- Netlify Functions 不保留跨调用内存状态；原独立 Node 服务的每 IP/每日请求数和并发计数不能原样用于多实例。本适配保持原服务侧按用户标识处理的校验，但不承诺跨实例限额。请在 Netlify 账户设置函数使用额度/告警；需要严格共享限额时应接入共享存储。
- 本地 `npm start` 仍适用于原独立 Node 部署。Netlify 线上入口由 Functions 提供，不运行 `server.mjs`。
- 若站点部署在自定义域名根路径，分享图 URL 使用当前域名；配置 DNS 与 HTTPS 后无需修改页面资源或分享图。

环境变量样例见 `.env.example`。Netlify 环境变量只在部署时/函数运行时使用，不会打包进浏览器资源。
