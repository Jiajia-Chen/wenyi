# 问易 WENYI

问易是一款中英双语易经网站，提供六十四卦查询、交互式起卦、3D 观象仪、AI 解读与卦象分享卡片。项目可部署为独立 Node.js 服务，也可部署到 Netlify（静态前端 + Netlify Functions）。

## 本地运行：独立 Node.js 服务

需要 Node.js 24.10 或更高版本。在项目目录执行：

```sh
cp .env.example .env
# 在 .env 中填写 DeepSeek 密钥
npm start
```

打开 http://localhost:3000。无需安装运行时 npm 依赖或构建。未配置密钥时，页面、3D、起卦和基础卦义可用，AI 解读不可用。不要使用 `file://` 直接打开 HTML。

## DeepSeek 配置

在本地 `.env` 或托管平台的**服务端环境变量**中配置：

```dotenv
DEEPSEEK_API_KEY=你的服务端密钥
DEEPSEEK_MODEL=deepseek-chat
DEEPSEEK_API_BASE=https://api.deepseek.com
```

密钥不得写入 `public/`、前端变量、ESP32 固件或 Git。AI 解读问题会发送给 DeepSeek；本服务不把问题和解读保存到数据库。第三方平台可能有自己的日志与数据政策。

## 部署到 Netlify

使用本仓库作为 Netlify 项目目录。`netlify.toml` 已配置发布目录 `public`、Functions 目录 `netlify/functions`，并将 `/api/reading` 与 `/share` 路由到对应函数。Build command 留空即可。

在 Netlify 的 Site configuration → Environment variables 设置 `DEEPSEEK_API_KEY` 和 `DEEPSEEK_MODEL=deepseek-chat`。`DEEPSEEK_API_BASE` 可省略，默认地址为 `https://api.deepseek.com`。保存后重新部署。完整步骤及限制见 [NETLIFY.md](NETLIFY.md)。

Netlify Functions 的实例间不共享内存计数；当前限流不是跨实例的全站硬额度。若需要严格共享限额或设备级额度，应接入共享存储和设备身份凭据。

## ESP32-C3 接口规划

当前 AI 路由为同源 `POST /api/reading`，Web 前端使用该接口。未来 ESP32-C3 可通过手机 2.4 GHz 热点以 Wi-Fi STA 模式访问同一 Netlify 后端。设备侧应验证 HTTPS 证书，密钥只保存在服务端。上线硬件前应定义精简请求/响应字段，并加入设备认证与共享限额；当前仓库尚未提供设备专属凭据系统。

## 测试

```sh
npm test
```

测试使用模拟模型响应，不消耗 DeepSeek 额度。部署后仍需在目标环境验证真实模型请求、HTTPS、分享预览和移动端显示。

## 分享功能与许可

网站可分享卦象链接、打开 X 发布框、下载 PNG 和复制链接。分享内容不含提问者的问题或私人 AI 解读。社交平台抓取预览及缓存由平台决定，详情见 [SHARING.md](SHARING.md)。

字体、Three.js 及图片素材的许可和署名要求随项目文件保留。自定义项目代码未附加新的开源授权；第三方素材请按各自许可使用。
