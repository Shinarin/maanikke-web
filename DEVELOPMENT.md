# MaaNikke 官网 · 开发文档

本文档总结本站的重写方案与实现要点，供后续维护参考。

## 一、项目背景

- 原站是 Vite + React 的构建产物（无源码），难以维护。
- 本站为手写静态页：零依赖、零构建。内容以 [Shinarin/MaaNikke](https://github.com/Shinarin/MaaNikke) README 为主，并通过 `interface.json` 与 `resource/announcement/Changelog.md` 校对任务和版本信息。
- 当前内容基线为 v3.0.2（2026-12-09）：完整包内置 Python 3.14.7、MaaFramework 5.14.3 / Agent 协议 8 及依赖；无需系统 Python，升级必须重新下载完整包，不再支持只替换三件套。
- 设计方向：**粉蓝插画 · 精修**——品牌色取自 hero 插画的樱粉 × 天蓝，插画本身是页面的主角。

## 二、设计系统（assets/style.css `:root`）

| 类别 | 取值 |
|---|---|
| 主色 | 樱粉 `--pink-500: #d65c8a` / `--pink-600: #bc4977` |
| 辅色 | 天蓝 `--blue-600: #3f6fa6` / `--blue-700: #335a86` |
| 底色 | 暖白纸 `--paper: #fffdfc`、次底 `--paper-2: #faf5f7` |
| 墨色 | `--ink-900: #2e2833`（标题）→ `--ink-400: #8b8296`（弱化） |
| 功能色 | amber（警告声明条）、red（危险）、green（适合） |
| 标题字体 | Noto Serif SC（Google Fonts，仅标题用衬线，正文系统字体栈） |
| 容器 / 圆角 | 1120px；卡片 18px、内层 12px、胶囊 999px |
| 阴影 | 粉灰双层柔和阴影，`--shadow-sm/md/lg` 三级 |
| 网格 | 8pt 间距体系 |

动效：`heroDrift` 缓慢漂浮（22s）、`reveal` 入场（IntersectionObserver 触发）、按钮/卡片 hover 微交互；全局响应 `prefers-reduced-motion`。

## 三、页面结构（index.html 自上至下）

1. **声明条** `.notice-strip`——固定在页面最顶端（非 sticky），amber 配色，"仅供学习与技术交流"等免责声明。
2. **导航** `.nav`——`position: sticky; top: 0`，常驻毛玻璃底；≤860px 切换为汉堡菜单 `.mobile-menu`（展开时 top 由 JS 对齐导航下缘）。
3. **Hero**——见下节详述。
4. **01 使用前必读** `#prerequisites`——适合/暂缓/定位三卡 + 设置要求（含界面截图）。
5. **02 快速上手** `#quickstart`——步骤卡 + section-daily 插画。
6. **03 使用方案** `#plans`——方案 A/B 选项卡（`.tab`）；B 含启动链 flowchain、三个步骤、四个 `<details>` 脚本详解（含 AHK 参数表）、最终效果 callout，右侧 battle 插画卡。
7. **04 程序组成** `#files`——文件职责表格。
8. **05 功能一览** `#features`——24 张用户任务卡 + 分类筛选 chips（`data-cat`：launch / reward / shop / daily / battle / base / event），带计数；不含 Interface 中的 `test` 调试任务。
9. **06 常见问题** `#faq`——10 条单开手风琴，Agent 问题按内置运行时说明处理。
10. **07 更新日志** `#changelog`——v3.0.2 至 v2.4.1 官方发布摘要，版本与日期以用户向 Changelog 为准。
11. **页脚**——footer.jpg 背景 + 完整声明 5 条 + 链接 + 致谢。

## 四、Hero 双人物构图（重点，改动最多）

为同时满足"左右视觉平衡"和"人物脸不被遮住"：

- `.hero-bg` 为 flex 容器，分左右两个半幅 `.hero-half-l / -r`，各 `object-fit: cover`：
  - 左：`section-battle.jpg`（狙击少女，脸在原图约 24% x 处，面朝右）。
  - 右：`hero.jpg` **CSS 镜像**（`scaleX(-1)`，动画 `heroDriftR` 内置翻转），白发少女面朝左。两人都朝向中央面板。
- **中缝融合**：右半幅 `width: calc(50% + 130px); margin-left: -130px`，并加左缘 `mask-image` 渐变，叠在左半幅上柔化拼接线。
- **脸部避让**：人物脸的位置随视口宽度变化，靠分断点的 `object-position` 控制——
  - 默认（>1440px）：左 `0% 42%` / 右 `38% 42%`
  - ≤1440px：左 `10%` / 右 `25%`
  - ≤1100px：左 `30%` / 右 `25%`，同时 `.hero-content` 收窄到 600px
  - ≤860px（移动端）：隐藏左半幅，右半幅充满（`object-position: 44% 42%`、去 mask），作为柔纱背景。
- 文字面板 `.hero-content`：居中磨砂玻璃（`backdrop-filter: blur(16px) saturate(1.25)` + 白边 + 28px 圆角），只遮天空不遮脸。
- `.scroll-hint`（向下滚动）在 ≤860px 隐藏（会与徽章重叠）。

**调脸的位置时**：改对应断点的 `object-position` 百分比即可；注意左右半幅方向相反——左半幅数值越大脸越靠左，右半幅（镜像）数值越小脸越靠右。

## 五、交互（assets/main.js）

无依赖原生 JS：导航滚动态、移动菜单开合（动态对齐 sticky 导航下缘）、IntersectionObserver 区块高亮 + reveal 入场、方案 A/B 选项卡、功能卡分类筛选（含计数）、FAQ 单开手风琴、页脚年份自动更新。

## 六、图片素材表（images/）

| 文件 | 用途 | 备注 |
|---|---|---|
| hero.jpg | hero 右半幅（镜像）、移动端单幅 | 白发少女主视觉 |
| section-battle.jpg | hero 左半幅 + 方案 B 右侧插图卡 | 两处复用，用户已确认可接受；卡片用 `object-position: 18% 50%` 保证脸可见 |
| section-daily.jpg | 快速上手插图 + 功能一览横幅 | |
| footer.jpg | 页脚背景 | 粉调夕阳少女 |
| config-startup.png / setting-*.png / task-*.png | 各设置与任务计划截图 | 界面实拍图 |
| logo.ico | 站点图标 + 导航 logo | |

## 七、维护注意事项

- **新插画进 hero**：替换对应半幅的 `src` 后，按第四节方法重调各断点 `object-position`，务必在 2550 / 1366 / 390 三种宽度下截图确认脸不被面板遮住。
- **新增功能卡**：加 `data-cat` 属性并同步筛选 chips 与计数逻辑。
- **临时文件**：一律放 `.tmp/`（已入 `.gitignore` 与部署 IGNORE），任务结束整个删除。
- **部署**：整目录直传，新增顶层目录如需排除，改 `deploy/deploy.mjs` 的 `IGNORE` 集合。
- 声明条高度变化时同步调整 `--strip-h`（当前 42px），它参与 hero 首屏高度计算。
