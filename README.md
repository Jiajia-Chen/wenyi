# WENYI 问易

**语言 / Language:** [简体中文](README.zh-CN.md) · [English](README.en.md)

WENYI is a bilingual I Ching website with 64 hexagrams, interactive casting, a 3D divination instrument, AI readings, and shareable hexagram cards. This repository contains a standalone Node.js deployment and a Netlify Functions configuration. The frontend assets and UI are shared by both deployment options.

本项目提供中英双语易经网站，包含六十四卦查询、交互式起卦、3D 观象仪、AI 解读与卦象分享卡片。仓库同时提供独立 Node.js 部署方式和 Netlify Functions 配置；两种方式共用同一套前端资源与界面。

## Quick links

- [中文说明与部署指南](README.zh-CN.md)
- [English setup and deployment guide](README.en.md)
- [Netlify deployment details](NETLIFY.md)
- [Sharing behavior and assets](SHARING.md)

## Quick start

Requires Node.js 24.10 or newer for the standalone server.

```sh
cp .env.example .env
# Add your DeepSeek key to .env (server-side only)
npm start
```

Open http://localhost:3000. Without a key, the frontend and offline hexagram features remain available; AI readings require `DEEPSEEK_API_KEY`.

## Security

Never put API keys in `public/`, client-side variables, firmware, or Git. Configure `DEEPSEEK_API_KEY` as a server environment variable. User questions submitted for AI readings are sent to DeepSeek. See the language-specific README files for deployment and operational details.
