/* 小高的多元工作台 —— 全部逻辑都在这个文件里，纯原生 JS，无需构建工具 */

const STORAGE_KEY = 'gao_tasks_v1';
const THEME_KEY = 'gao_theme_v1';
const MODULE_KEY = 'gao_module_v1';
const NAV_KEY = 'gao_nav_pos_v1';
// 导航栏位置：top 顶部横向 / side 左侧竖栏；窄窗口统一回退顶部换行
const NAV_POSITIONS = ['top', 'side'];
// 已注册的模块：task 已上线，其余为占位窗口；新增模块时在这里和 index.html 的 moduleNav / module-panel 同步加
const MODULES = ['task', 'notes', 'pomodoro', 'habit', 'ledger', 'countdown', 'toolbox'];
const CATEGORIES = ['工作', '生活', '学习', '其他'];
const CATEGORY_COLORS = { 工作: '#4f46e5', 生活: '#10b981', 学习: '#f59e0b', 其他: '#94a3b8' };
const PRIORITY_CLASS = { 高: 'high', 中: 'mid', 低: 'low' };
const DONUT_CIRCUMFERENCE = 2 * Math.PI * 62; // 与 CSS 中 r="62" 对应

let storageOk = true;
let tasks = loadTasks();
let filter = 'all';
let keyword = '';

// ---------- 工具函数 ----------
function todayStr(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

// 所有 localStorage 读写统一走这里：存储被禁用时不再让脚本中断
function showStorageWarning(detail) {
  const box = document.getElementById('storageAlert');
  if (!box) return;
  box.hidden = false;
  box.textContent = `本地存储不可用，改动只在本次打开时有效，刷新后会丢失（${detail}）。请检查是否处于无痕/隐私模式，或浏览器是否禁止了此站点的 Cookie 与站点数据；重要任务请用页脚「导出备份」保存。`;
  const status = document.getElementById('storageStatus');
  if (status) status.textContent = '⚠️ 当前未能保存，刷新后改动会丢失';
}

function updateStorageStatus(note) {
  const el = document.getElementById('storageStatus');
  if (!el || !storageOk) return;
  const time = new Date().toTimeString().slice(0, 5);
  el.textContent = note || `已保存到本机浏览器 · ${time} · 不会上传服务器`;
}

function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    storageOk = false;
    console.warn('读取本地存储失败', e);
    showStorageWarning(e.name || '读取被拒绝');
    return null;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
    storageOk = true;
    const box = document.getElementById('storageAlert');
    if (box) box.hidden = true;
    updateStorageStatus();
    return true;
  } catch (e) {
    storageOk = false;
    console.warn('写入本地存储失败', e);
    showStorageWarning(e.name || '写入被拒绝');
    return false;
  }
}

function normalizeTasks(list) {
  return list.filter(t => t && typeof t === 'object' && typeof t.title === 'string');
}

function demoTasks() {
  // 首次打开时的示例数据，方便直接看到图表效果
  return [
    { id: 'demo1', title: '把个人网站上线到 GitHub Pages', category: '工作', priority: '高', due: todayStr(1), done: false, doneAt: null, createdAt: todayStr(-2) },
    { id: 'demo2', title: '读 20 页书', category: '学习', priority: '中', due: todayStr(2), done: false, doneAt: null, createdAt: todayStr(-1) },
    { id: 'demo3', title: '整理房间、扔掉没用的东西', category: '生活', priority: '低', due: todayStr(3), done: false, doneAt: null, createdAt: todayStr() },
    { id: 'demo4', title: '配置好 GitHub 账号', category: '工作', priority: '高', due: todayStr(-1), done: true, doneAt: todayStr(-1), createdAt: todayStr(-3) },
    { id: 'demo5', title: '晚上出去散步', category: '生活', priority: '中', due: todayStr(-2), done: true, doneAt: todayStr(-2), createdAt: todayStr(-2) }
  ];
}

function loadTasks() {
  const raw = safeGet(STORAGE_KEY);
  if (raw !== null) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return normalizeTasks(parsed);
    } catch (e) {
      console.warn('本地数据格式异常，使用示例数据', e);
    }
  }
  // 首次打开或数据损坏时即写盘，避免示例数据被误认为「已保存的任务」
  const demo = demoTasks();
  safeSet(STORAGE_KEY, JSON.stringify(demo));
  return demo;
}

function saveTasks() {
  return safeSet(STORAGE_KEY, JSON.stringify(tasks));
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- 渲染 ----------
function render() {
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const rate = total ? Math.round(done / total * 100) : 0;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statDone').textContent = done;
  document.getElementById('statTodo').textContent = total - done;
  document.getElementById('statRate').textContent = rate + '%';

  // 环形图
  const fg = document.getElementById('donutFg');
  fg.style.strokeDashoffset = DONUT_CIRCUMFERENCE * (1 - rate / 100);
  document.getElementById('donutRate').textContent = rate + '%';
  document.getElementById('donutNote').textContent = total
    ? `${done} / ${total} 项已完成${rate === 100 ? '，全部搞定 🎉' : ''}`
    : '还没有任务，添加后这里会动起来';

  renderCategoryBars();
  renderWeekBars();
  renderList();
}

function renderCategoryBars() {
  const box = document.getElementById('categoryBars');
  const max = Math.max(1, ...CATEGORIES.map(c => tasks.filter(t => t.category === c).length));
  box.innerHTML = CATEGORIES.map(c => {
    const count = tasks.filter(t => t.category === c).length;
    return `<div class="bar-row">
      <span>${c}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${count / max * 100}%;background:${CATEGORY_COLORS[c]}"></div></div>
      <span class="bar-num">${count}</span>
    </div>`;
  }).join('');
}

function renderWeekBars() {
  const box = document.getElementById('weekBars');
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = todayStr(i - 6);
    const count = tasks.filter(t => t.done && t.doneAt === date).length;
    return { label: date.slice(5).replace('-', '/'), count };
  });
  const max = Math.max(1, ...days.map(d => d.count));
  box.innerHTML = days.map(d => `<div class="spark-col" title="${d.label} 完成 ${d.count} 项">
      <span class="spark-num">${d.count || ''}</span>
      <div class="spark-bar ${d.count ? '' : 'zero'}" style="height:${d.count ? Math.max(10, d.count / max * 72) : 4}px"></div>
      <span class="spark-label">${d.label}</span>
    </div>`).join('');
}

function renderList() {
  const list = document.getElementById('taskList');
  const visible = tasks.filter(t => {
    if (filter === 'todo' && t.done) return false;
    if (filter === 'done' && !t.done) return false;
    return !keyword || t.title.toLowerCase().includes(keyword) || t.category.includes(keyword);
  });
  // 未完成排前面，再按创建日期倒序
  visible.sort((a, b) => (a.done - b.done) || String(b.createdAt).localeCompare(String(a.createdAt)));

  document.getElementById('emptyTip').hidden = visible.length > 0;
  list.innerHTML = visible.map(t => {
    const overdue = !t.done && t.due && t.due < todayStr();
    return `<li class="task-item ${t.done ? 'done' : ''}">
      <input class="task-check" type="checkbox" data-id="${t.id}" ${t.done ? 'checked' : ''} aria-label="标记完成">
      <div class="task-main">
        <div class="task-title">${escapeHtml(t.title)}</div>
        <div class="task-meta">
          <span class="tag">${escapeHtml(t.category)}</span>
          <span class="tag ${PRIORITY_CLASS[t.priority] || ''}">${escapeHtml(t.priority)}优先级</span>
          ${t.due ? `<span class="tag" style="${overdue ? 'color:var(--red)' : ''}">截止 ${escapeHtml(t.due)}${overdue ? ' · 已逾期' : ''}</span>` : ''}
        </div>
      </div>
      <button class="del-btn" type="button" data-del="${t.id}" title="删除">✕</button>
    </li>`;
  }).join('');
}

// ---------- 交互 ----------
document.getElementById('taskForm').addEventListener('submit', e => {
  e.preventDefault();
  const title = document.getElementById('titleInput').value.trim();
  if (!title) return;
  tasks.push({
    id: 't' + Date.now() + Math.random().toString(36).slice(2, 6),
    title,
    category: document.getElementById('categoryInput').value,
    priority: document.getElementById('priorityInput').value,
    due: document.getElementById('dateInput').value,
    done: false,
    doneAt: null,
    createdAt: todayStr()
  });
  saveTasks();
  render();
  e.target.reset();
});

document.getElementById('taskList').addEventListener('change', e => {
  if (!e.target.matches('.task-check')) return;
  const t = tasks.find(x => x.id === e.target.dataset.id);
  if (!t) return;
  t.done = e.target.checked;
  t.doneAt = t.done ? todayStr() : null;
  saveTasks();
  render();
});

document.getElementById('taskList').addEventListener('click', e => {
  const btn = e.target.closest('[data-del]');
  if (!btn) return;
  tasks = tasks.filter(x => x.id !== btn.dataset.del);
  saveTasks();
  render();
});

document.getElementById('filterTabs').addEventListener('click', e => {
  const tab = e.target.closest('.tab');
  if (!tab) return;
  filter = tab.dataset.filter;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === tab));
  renderList();
});

document.getElementById('searchInput').addEventListener('input', e => {
  keyword = e.target.value.trim().toLowerCase();
  renderList();
});

document.getElementById('clearDoneBtn').addEventListener('click', () => {
  const n = tasks.filter(t => t.done).length;
  if (!n) return;
  if (!confirm(`确定删除 ${n} 条已完成任务？`)) return;
  tasks = tasks.filter(t => !t.done);
  saveTasks();
  render();
});

// 主题切换
const themeBtn = document.getElementById('themeBtn');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  safeSet(THEME_KEY, theme);
}
applyTheme(safeGet(THEME_KEY) || 'light');
themeBtn.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

// 多标签页同步：避免旧标签页用过期数据覆盖新改动
window.addEventListener('storage', e => {
  if (e.key !== STORAGE_KEY || e.newValue === null) return;
  try {
    const parsed = JSON.parse(e.newValue);
    if (!Array.isArray(parsed)) return;
    tasks = normalizeTasks(parsed);
    render();
    updateStorageStatus('已同步其它标签页的改动');
  } catch (err) {
    console.warn('同步本地数据失败', err);
  }
});

// 备份与恢复：换浏览器、清缓存时用来保住数据
document.getElementById('exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gao-tasks-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

const importFile = document.getElementById('importFile');
document.getElementById('importBtn').addEventListener('click', () => importFile.click());
importFile.addEventListener('change', () => {
  const file = importFile.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed)) throw new Error('不是任务数组');
      const clean = normalizeTasks(parsed);
      if (!clean.length && parsed.length) throw new Error('没有有效任务');
      tasks = clean;
      saveTasks();
      render();
      updateStorageStatus(`已导入 ${tasks.length} 条任务`);
    } catch (err) {
      alert('导入失败：请选择本网站导出的 JSON 备份文件。');
    }
    importFile.value = '';
  };
  reader.readAsText(file);
});

// 模块切换：一次只显示一个模块面板，并记住上次所在模块
function switchModule(id) {
  if (!MODULES.includes(id)) id = 'task';
  document.querySelectorAll('[data-module-panel]').forEach(p => {
    p.hidden = p.dataset.modulePanel !== id;
  });
  document.querySelectorAll('#moduleNav .module-tab').forEach(btn => {
    const active = btn.dataset.module === id;
    btn.classList.toggle('active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
  safeSet(MODULE_KEY, id);
}

document.getElementById('moduleNav').addEventListener('click', e => {
  const btn = e.target.closest('.module-tab');
  if (btn) switchModule(btn.dataset.module);
});

// 设置：导航栏位置（顶部横向 / 左侧竖栏），记在本机浏览器
const appEl = document.querySelector('.app');
const settingsDialog = document.getElementById('settingsDialog');
const navRadios = document.querySelectorAll('input[name="navPos"]');

function applyNavPos(pos) {
  if (!NAV_POSITIONS.includes(pos)) pos = 'top';
  appEl.dataset.nav = pos;
  navRadios.forEach(r => { r.checked = r.value === pos; });
  safeSet(NAV_KEY, pos);
}

document.getElementById('settingsBtn').addEventListener('click', () => settingsDialog.showModal());
document.getElementById('settingsCloseBtn').addEventListener('click', () => settingsDialog.close());
settingsDialog.addEventListener('click', e => {
  if (e.target === settingsDialog) settingsDialog.close();
});
navRadios.forEach(r => r.addEventListener('change', () => {
  if (r.checked) applyNavPos(r.value);
}));

// 占位模块：窗口里的按钮点了给一句「开发中」提示，不做实际功能
document.querySelectorAll('.module-soon').forEach(panel => {
  panel.addEventListener('click', e => {
    const btn = e.target.closest('.soon-btn');
    if (!btn) return;
    const tip = panel.querySelector('[data-soon-tip]');
    if (tip) tip.hidden = false;
  });
});

// 顶部日期
const now = new Date();
document.getElementById('todayText').textContent =
  `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日 · 一个网址，一堆顺手的小工具`;

switchModule(safeGet(MODULE_KEY) || 'task');
applyNavPos(safeGet(NAV_KEY) || 'top');
render();
