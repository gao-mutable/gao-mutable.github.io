# 小高的多元工作台

一个零依赖的纯静态网站，托管在 GitHub Pages，**不用买服务器**，打开网址就能用。顶部模块栏在多个本地小工具之间切换，目前「任务看板」已上线，其余模块是占位交互窗口，后续逐个补齐。

## 模块一览

| 模块 | 状态 | 说明 |
| --- | --- | --- |
| 📋 任务看板 | ✅ 已上线 | 增删改查、筛选搜索、图表可视化、本地保存 |
| 📝 备忘录 | 🚧 占位窗口 | 随手记灵感、会议要点 |
| ⏱️ 番茄钟 | 🚧 占位窗口 | 专注计时与休息提醒 |
| ✅ 习惯打卡 | 🚧 占位窗口 | 每日打卡、连续天数 |
| 💰 记账本 | 🚧 占位窗口 | 收支记录与分类统计 |
| ⏳ 倒计时 | 🚧 占位窗口 | 重要日子倒数 |
| 🧮 快捷工具 | 🚧 占位窗口 | 计算器、单位换算、时间戳 |

占位窗口 = 只有窗口外观和一句「开发中」提示，点了不会保存任何数据。

## 现在有什么功能

- **多模块框架**：顶部导航切换模块，并记住上次停留的模块（`gao_module_v1`）
- **导航位置设置**：顶栏 ⚙️ 里可把导航栏切换为「顶部横向」或「左侧栏」（`gao_nav_pos_v1`）；窗口变窄时两种模式都自动换成顶部换行，所有模块始终可见
- **任务看板**：添加 / 完成 / 删除任务，支持分类、优先级、截止日期
- 按「全部 / 待办 / 已完成」筛选 + 关键词搜索
- 一键清理已完成任务
- 数据可视化：完成率环形图、分类分布柱状图、近 7 天完成量柱状图
- 深浅色主题切换、手机端自适应
- 数据存在浏览器 `localStorage`，刷新不丢，不上传任何服务器
- 保存状态实时提示、存储不可用时明确告警、多标签页自动同步、JSON 导出/导入备份

## 文件结构

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面结构：模块导航、任务看板面板、各占位模块窗口 |
| `styles.css` | 样式与配色（顶部 `:root` 集中定义颜色） |
| `app.js` | 全部交互逻辑、模块切换、设置与图表绘制 |
| `CHANGELOG.md` | 每次提交的「改了什么 + 为什么改」记录 |
| `.githooks/commit-msg` | 提交前校验：commit message 必须带 `Why:` / `为什么：` |
| `.nojekyll` | 让 GitHub Pages 直接按原样发布文件 |

## 怎么改

1. **改标题 / 文案**：打开 `index.html`，搜索「小高的多元工作台」直接替换。
2. **改配色**：打开 `styles.css`，改最上面 `:root` 里的颜色值。
3. **改分类**：`index.html` 里 `<select id="categoryInput">` 的 `<option>` + `app.js` 里的 `CATEGORIES` 和 `CATEGORY_COLORS` 两处同步改。
4. **加新模块**：三处同步——`index.html` 的 `#moduleNav` 加一个 `data-module="xxx"` 的按钮、加一个 `data-module-panel="xxx"` 的 `<section class="module-panel">`、`app.js` 顶部 `MODULES` 数组加 `'xxx'`。占位模块直接复制任意一个 `.module-soon` 窗口改文案即可。
5. **把占位模块做成真功能**：把对应 `<section class="module-soon">` 里的窗口内容换成真实界面，再在 `app.js` 里写交互逻辑；存储键建议用新的 `gao_xxx_v1`，不要动 `gao_tasks_v1`。
6. **导航栏位置**：用户在页面右上角 ⚙️ 设置里自己选（顶部 / 左侧），存 `gao_nav_pos_v1`；样式在 `styles.css` 的 `.app[data-nav="side"]` 和 `@media (max-width: 700px)` 两处。

## 提交规范（为什么改）

每次 commit 都要能回答「为什么改」，两样一起做：

1. **commit message 写成带原因的两段**：

   ```text
   标题：做了什么改动

   Why: 为什么做这个改动 / 解决什么问题
   ```

2. **同步更新 `CHANGELOG.md`**：在顶部加一条，写清日期、改了什么、为什么。

仓库自带 `.githooks/commit-msg` 校验，缺 `Why:` / `为什么：` 会直接拦下提交。新环境克隆后执行一次即可启用：

```bash
git config core.hooksPath .githooks
```

在 GitHub 网页上直接提交时 hook 不生效，请手动按上面格式写说明并补 `CHANGELOG.md`。

改完提交到 GitHub：

```bash
git add .
git commit -m "更新网站"
git push
```

推送后约 1 分钟，刷新网站就能看到新版本（如果没更新，去仓库 Settings → Pages 确认部署状态，或强制刷新浏览器 Ctrl+F5）。

## 数据保存与排查

任务存在浏览器 `localStorage`（键名 `gao_tasks_v1`），主题存 `gao_theme_v1`，上次所在模块存 `gao_module_v1`，导航位置存 `gao_nav_pos_v1`，**只认「同一浏览器 + 同一网址」**：

- `https://gao-mutable.github.io/` 和本地双击 `index.html` 的存储互相独立，电脑和手机也不共享。
- 无痕/隐私模式、浏览器设置「关闭时清除站点数据」、或被禁用 Cookie/站点数据时，刷新就会丢。此时页面顶部会显示红色告警条，页脚状态也会变成「当前未能保存」。
- 页脚「导出备份」可下载 JSON，「导入备份」可恢复，换浏览器或清缓存前建议先导出。
- 同时开多个标签页时会自动同步，不会用旧页面覆盖新改动。

**怎么确认保存正常**：添加一条任务 → 看页脚出现「已保存到本机浏览器 · HH:MM」→ 刷新页面，任务还在。

## 本地预览

直接双击 `index.html` 就能打开；或者在项目目录运行：

```bash
python -m http.server 8000
```

然后浏览器访问 http://localhost:8000

## 发布说明

仓库名 `gao-mutable.github.io` 是 GitHub 的「用户站点」仓库， Pages 开启后的公开地址为：

https://gao-mutable.github.io/

在仓库 **Settings → Pages → Build and deployment** 中，Source 选 `Deploy from a branch`，Branch 选 `main`（或 `master`）`/ (root)`，Save 即可。
