# 小高的任务看板

一个零依赖的纯静态网站，托管在 GitHub Pages，**不用买服务器**，打开网址就能用。

## 现在有什么功能

- 添加 / 完成 / 删除任务，支持分类、优先级、截止日期
- 按「全部 / 待办 / 已完成」筛选 + 关键词搜索
- 一键清理已完成任务
- 数据可视化：完成率环形图、分类分布柱状图、近 7 天完成量柱状图
- 深浅色主题切换、手机端自适应
- 数据存在浏览器 `localStorage`，刷新不丢，不上传任何服务器
- 保存状态实时提示、存储不可用时明确告警、多标签页自动同步、JSON 导出/导入备份

## 文件结构

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面结构（标题、表单、图表容器） |
| `styles.css` | 样式与配色（顶部 `:root` 集中定义颜色） |
| `app.js` | 全部交互逻辑与图表绘制 |
| `.nojekyll` | 让 GitHub Pages 直接按原样发布文件 |

## 怎么改

1. **改标题 / 文案**：打开 `index.html`，搜索「小高的任务看板」直接替换。
2. **改配色**：打开 `styles.css`，改最上面 `:root` 里的颜色值。
3. **改分类**：`index.html` 里 `<select id="categoryInput">` 的 `<option>` + `app.js` 里的 `CATEGORIES` 和 `CATEGORY_COLORS` 两处同步改。
4. **加新功能**：全部逻辑在 `app.js`，改完保存即可。

改完提交到 GitHub：

```bash
git add .
git commit -m "更新网站"
git push
```

推送后约 1 分钟，刷新网站就能看到新版本（如果没更新，去仓库 Settings → Pages 确认部署状态，或强制刷新浏览器 Ctrl+F5）。

## 数据保存与排查

任务存在浏览器 `localStorage`（键名 `gao_tasks_v1`），**只认「同一浏览器 + 同一网址」**：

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
