/* 小高的任务看板 —— 全部逻辑都在这个文件里，纯原生 JS，无需构建工具 */

const STORAGE_KEY = 'gao_tasks_v1';
const THEME_KEY = 'gao_theme_v1';
const CATEGORIES = ['工作', '生活', '学习', '其他'];
const CATEGORY_COLORS = { 工作: '#4f46e5', 生活: '#10b981', 学习: '#f59e0b', 其他: '#94a3b8' };
const PRIORITY_CLASS = { 高: 'high', 中: 'mid', 低: 'low' };
const DONUT_CIRCUMFERENCE = 2 * Math.PI * 62; // 与 CSS 中 r="62" 对应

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

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('读取本地数据失败，使用示例数据', e);
  }
  // 首次打开时的示例数据，方便直接看到图表效果
  return [
    { id: 'demo1', title: '把个人网站上线到 GitHub Pages', category: '工作', priority: '高', due: todayStr(1), done: false, doneAt: null, createdAt: todayStr(-2) },
    { id: 'demo2', title: '读 20 页书', category: '学习', priority: '中', due: todayStr(2), done: false, doneAt: null, createdAt: todayStr(-1) },
    { id: 'demo3', title: '整理房间、扔掉没用的东西', category: '生活', priority: '低', due: todayStr(3), done: false, doneAt: null, createdAt: todayStr() },
    { id: 'demo4', title: '配置好 GitHub 账号', category: '工作', priority: '高', due: todayStr(-1), done: true, doneAt: todayStr(-1), createdAt: todayStr(-3) },
    { id: 'demo5', title: '晚上出去散步', category: '生活', priority: '中', due: todayStr(-2), done: true, doneAt: todayStr(-2), createdAt: todayStr(-2) }
  ];
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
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
  localStorage.setItem(THEME_KEY, theme);
}
applyTheme(localStorage.getItem(THEME_KEY) || 'light');
themeBtn.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

// 顶部日期
const now = new Date();
document.getElementById('todayText').textContent =
  `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日 · 把想做的事记下来，剩下的交给图表`;

render();
