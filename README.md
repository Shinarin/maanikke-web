# MaaNikke 官网（maanikke-web）

[MaaNikke](https://github.com/Shinarin/MaaNikke) —— 《胜利女神：NIKKE》国服每日任务自动化工具的官方介绍站。纯手写静态页（HTML + CSS + JS），无框架、无构建步骤。当前内容对应主项目 v3.0.2，依据主仓库 README、`interface.json` 和用户向更新日志编排。

## 目录结构

```
├── index.html          # 单页全部内容（声明条 / 导航 / hero / 七个内容区 / 页脚）
├── assets/
│   ├── style.css       # 设计系统 + 全部样式（约 2000 行，含响应式与动效）
│   └── main.js         # 导航状态、移动菜单、滚动高亮、选项卡、功能筛选、FAQ 手风琴
├── images/             # 插画与界面截图（见 DEVELOPMENT.md 素材表）
├── deploy/
│   └── deploy.mjs      # Cloudflare Pages 直传部署脚本
└── .gitignore          # 忽略 .tmp/ 等临时目录
```

## 本地预览

```bash
python -m http.server 8123 --bind 127.0.0.1
# 打开 http://127.0.0.1:8123
```

任意静态文件服务器均可，无其他依赖。

## 部署

```bash
# 需要 Cloudflare API Token（Pages 写权限）
set CF_API_TOKEN=xxx          # Windows
# export CF_API_TOKEN=xxx     # bash

node deploy/deploy.mjs
```

- 可选环境变量：`CF_ACCOUNT_ID`（不提供则自动取第一个账号）、`CF_PROJECT`（默认 `maanikke`）。
- 脚本按 wrangler 同款哈希规则直传整个站点目录，自动跳过 `.npm-cache`、`node_modules`、`deploy`、`.git`、`.wrangler`、`.tmp`。

## 开发说明

设计系统、页面结构、关键实现细节与维护注意事项见 [DEVELOPMENT.md](./DEVELOPMENT.md)。
