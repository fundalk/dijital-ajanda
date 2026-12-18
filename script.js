/* =========================================================
   MyDay – Dijital Ajandam | script.js
   Tüm veriler tarayıcının localStorage alanında saklanır,
   sayfa yenilense bile kaybolmaz.
   ========================================================= */
'use strict';

/* ---------------------------------------------------------
   1) SABİTLER VE YARDIMCI FONKSİYONLAR
--------------------------------------------------------- */
const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const DAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const PRIORITY = {
  low: { label: 'Düşük', order: 3 },
  medium: { label: 'Orta', order: 2 },
  high: { label: 'Yüksek', order: 1 }
};
const TYPES = {
  etkinlik: { label: 'Etkinlik', icon: '🎉' },
  calisma: { label: 'Ders Çalışma', icon: '📖' },
  gorev: { label: 'Görev', icon: '✅' }
};
const NOTE_COLORS = { pembe: '#F4C2C2', lila: '#DCD6F7', nane: '#C7F0DB', sari: '#FFF1B8', mavi: '#BFE0F5' };
const NOTE_COLOR_LABELS = { pembe: '🌸 Pembe', lila: '💜 Lila', nane: '🌿 Nane', sari: '🌼 Sarı', mavi: '🩵 Mavi' };
const STICKY_COLORS = ['#FFF1B8', '#F4C2C2', '#DCD6F7', '#C7F0DB', '#BFE0F5'];

const QUOTES = [
  'Küçük adımlar, büyük yolculukların başlangıcıdır.',
  'Bugün yapabileceğini yarına bırakma; yarın yeni hedeflere yer aç.',
  'Başarı, her gün tekrarlanan küçük çabaların toplamıdır.',
  'Hayal et, planla, harekete geç.',
  'Mükemmel olmayı bekleme; başla ve gelişerek devam et.',
  'Disiplin, motivasyonun bittiği yerde devreye giren süper güçtür.',
  'Zor görünen her şey, parçalara bölündüğünde kolaylaşır.',
  'Bugünkü emeğin, gelecekteki özgüvenin olur.',
  'Düştüğün yerden kalkmak, hiç düşmemekten daha değerlidir.',
  'Odaklan, nefes al, devam et.',
  'Her yeni gün, yeni bir sayfa açar.',
  'Hedefine giden yolda en önemli adım, ilk adımdır.',
  'Sabır ve istikrar, en büyük başarıların sırrıdır.',
  'Kendine inan; yolun yarısını zaten geçmişsin.',
  'Yıldızlara ulaşamasan bile, yolda harika yerler görürsün.'
];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const pad = n => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const dayIndex = d => (d.getDay() + 6) % 7; // Pazartesi = 0
const todayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeColor = c => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#c9b8f5');

function fmtDuration(min) {
  const h = Math.floor(min / 60), m = min % 60;
  if (h && m) return `${h} sa ${m} dk`;
  if (h) return `${h} sa`;
  return `${m} dk`;
}
function dayDiff(date) {
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(date); b.setHours(0, 0, 0, 0);
  return Math.round((b - a) / 86400000);
}
function dateLabel(key) {
  const d = parseKey(key), diff = dayDiff(d);
  if (diff === 0) return 'Bugün';
  if (diff === 1) return 'Yarın';
  if (diff === -1) return 'Dün';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
function opts(list, selected) {
  return list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(selected) ? 'selected' : ''}>${esc(l)}</option>`).join('');
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------------------------------------------------------
   2) KALICI VERİ (localStorage)
--------------------------------------------------------- */
const Store = {
  prefix: 'myday_',
  get(key, def) {
    try {
      const v = localStorage.getItem(this.prefix + key);
      return v === null ? def : JSON.parse(v);
    } catch (e) { return def; }
  },
  set(key, val) {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(val));
      return true;
    } catch (e) {
      toast('⚠️ Kayıt yapılamadı: tarayıcı depolama alanı dolu olabilir.');
      return false;
    }
  }
};

const state = {
  name: Store.get('name', ''),
  theme: Store.get('theme', 'galaxy'),
  todos: Store.get('todos', []),
  planner: Store.get('planner', []),
  courses: Store.get('courses', []),
  notes: Store.get('notes', []),
  habits: Store.get('habits', []),
  goals: Store.get('goals', []),
  vision: Store.get('vision', []),
  pomo: Store.get('pomo', {})
};
const pomoSettings = Object.assign({ work: 25, short: 5, long: 15 }, Store.get('pomoSettings', {}));
const save = key => Store.set(key, state[key]);

/* ---------------------------------------------------------
   3) ORTAK DÜZENLEME PENCERESİ (modal)
--------------------------------------------------------- */
const modal = $('#modal');
let modalSave = null;

function openModal({ title, fields, onSave, saveLabel }) {
  $('#modalTitle').textContent = title;
  $('#modalFields').innerHTML = fields.map(f => {
    const id = 'mf_' + f.name;
    let input;
    if (f.type === 'select') {
      input = `<select id="${id}" name="${f.name}">${opts(f.options, f.value)}</select>`;
    } else if (f.type === 'textarea') {
      input = `<textarea id="${id}" name="${f.name}" rows="6">${esc(f.value || '')}</textarea>`;
    } else {
      input = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(f.value || '')}" ${f.required ? 'required' : ''} ${f.maxlength ? `maxlength="${f.maxlength}"` : ''} ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''}>`;
    }
    return `<label class="field"><span>${esc(f.label)}</span>${input}</label>`;
  }).join('');
  modalSave = onSave;
  $('#modalForm button[type="submit"]').textContent = saveLabel || '💾 Kaydet';
  modal.showModal();
  const first = $('#modalFields input, #modalFields textarea, #modalFields select');
  if (first) first.focus();
}
$('#modalForm').addEventListener('submit', e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const fn = modalSave;
  modalSave = null;
  modal.close();
  if (fn) fn(data);
});
$('#modalCancel').addEventListener('click', () => modal.close());
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

/* Tıklama olaylarını (data-action) tek yerden yönetmek için yardımcı */
function delegate(container, handler) {
  container.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el || !container.contains(el)) return;
    const holder = el.closest('[data-id]');
    handler(el.dataset.action, holder ? holder.dataset.id : null, el, e);
  });
}

/* ---------------------------------------------------------
   4) TEMA, MENÜ VE SAYFA GEÇİŞLERİ
--------------------------------------------------------- */
const PAGE_TITLES = {
  home: '🏠 Ana Sayfa',
  planner: '📅 Takvimim',
  todos: '✅ Yapılacaklar',
  courses: '📚 Ders Programım',
  notes: '📝 Notlarım',
  habits: '🌱 Alışkanlıklarım',
  goals: '🎯 Hedeflerim',
  vision: '✨ Vizyon Panosu',
  pomodoro: '⏱️ Pomodoro'
};

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  $('#themeToggle').textContent = state.theme === 'galaxy' ? '🌗 Tema: Galaxy' : '🌗 Tema: Krem';
}
$('#themeToggle').addEventListener('click', () => {
  state.theme = state.theme === 'galaxy' ? 'light' : 'galaxy';
  save('theme');
  applyTheme();
});

const sidebar = $('#sidebar'), overlay = $('#overlay');
function openSidebar() { sidebar.classList.add('open'); overlay.classList.add('show'); }
function closeSidebar() { sidebar.classList.remove('open'); overlay.classList.remove('show'); }
$('#burger').addEventListener('click', openSidebar);
overlay.addEventListener('click', closeSidebar);

function showPage(name) {
  if (!PAGE_TITLES[name]) name = 'home';
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + name));
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === name));
  $('#pageTitle').textContent = PAGE_TITLES[name];
  closeSidebar();
  if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
  window.scrollTo(0, 0);
}
$('#nav').addEventListener('click', e => {
  const b = e.target.closest('.nav-item');
  if (b) showPage(b.dataset.page);
});
window.addEventListener('hashchange', () => showPage(location.hash.slice(1)));

/* ---------------------------------------------------------
   5) ANA SAYFA (DASHBOARD)
--------------------------------------------------------- */
let quoteShift = 0;
let lastDayKey = todayKey();

function dayOfYear() {
  const n = new Date();
  return Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 86400000);
}
function renderQuote() {
  $('#quoteText').textContent = QUOTES[(dayOfYear() + quoteShift) % QUOTES.length];
}
$('#newQuote').addEventListener('click', () => { quoteShift++; renderQuote(); });

function greeting(hour) {
  if (hour < 5) return 'İyi geceler 🌙';
  if (hour < 12) return 'Günaydın ☀️';
  if (hour < 18) return 'İyi günler 🌤️';
  if (hour < 22) return 'İyi akşamlar 🌆';
  return 'İyi geceler 🌙';
}
function tickClock() {
  const now = new Date();
  $('#heroClock').textContent = now.toLocaleTimeString('tr-TR');
  $('#miniClock').textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  $('#heroDate').textContent = now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#heroHello').textContent = greeting(now.getHours());
  $('#heroName').textContent = state.name ? `Hoş geldin, ${state.name}! 🌟` : 'MyDay\'e hoş geldin! 🌟';
  if (todayKey() !== lastDayKey) {   // gece yarısı geçtiyse her şeyi yenile
    lastDayKey = todayKey();
    $('#todoDate').value = lastDayKey;
    refreshAll();
  }
}

function askName(first) {
  openModal({
    title: first ? '👋 Merhaba! Sana nasıl hitap edelim?' : '✏️ İsmini değiştir',
    fields: [{ name: 'name', label: 'Adın', value: state.name, required: true, maxlength: 30, placeholder: 'Örn: Ayşe' }],
    onSave: d => {
      state.name = d.name.trim();
      save('name');
      tickClock();
      toast(`Merhaba ${state.name}! 💜`);
    }
  });
}
$('#changeName').addEventListener('click', () => askName(false));

/* Bir sonraki tekrar eden olayın tarihi (haftalık planlayıcı + ders programı) */
function nextOccurrence(day, time) {
  const now = new Date();
  const [h, m] = time.split(':').map(Number);
  const diff = (day - dayIndex(now) + 7) % 7;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, h, m, 0);
  if (d < now) d.setDate(d.getDate() + 7);
  return d;
}
function getUpcoming(limit) {
  const items = [];
  state.planner.forEach(p => items.push({
    title: p.title, date: nextOccurrence(p.day, p.start), end: p.end,
    icon: TYPES[p.type] ? TYPES[p.type].icon : '📌', sub: TYPES[p.type] ? TYPES[p.type].label : ''
  }));
  state.courses.forEach(c => items.push({
    title: c.name, date: nextOccurrence(c.day, c.start), end: c.end,
    icon: '📚', sub: ['Ders', c.room].filter(Boolean).join(' • ')
  }));
  items.sort((a, b) => a.date - b.date);
  return items.slice(0, limit);
}
function whenLabel(date) {
  const diff = dayDiff(date);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (diff === 0) return `Bugün ${time}`;
  if (diff === 1) return `Yarın ${time}`;
  return `${DAYS[dayIndex(date)]} ${time}`;
}

function renderHome() {
  const tk = todayKey();
  const todays = state.todos.filter(t => t.date === tk);
  const done = todays.filter(t => t.done).length;
  const pct = todays.length ? Math.round(done / todays.length * 100) : 0;
  $('#statToday').textContent = todays.length;
  $('#statDone').textContent = done;
  $('#statLeft').textContent = todays.length - done;
  $('#dayProgressBar').style.width = pct + '%';
  $('#dayProgressText').textContent = '%' + pct;

  const rec = state.pomo[tk];
  $('#statFocus').textContent = fmtDuration(Math.round(((rec && rec.seconds) || 0) / 60));

  // Yaklaşan etkinlikler
  const up = getUpcoming(6);
  $('#upcomingList').innerHTML = up.length
    ? up.map(u => `
      <li>
        <span class="up-icon">${u.icon}</span>
        <div class="up-body"><strong>${esc(u.title)}</strong><small>${esc(u.sub)}${u.end ? ' • ' + pad(u.date.getHours()) + ':' + pad(u.date.getMinutes()) + '–' + esc(u.end) : ''}</small></div>
        <span class="up-when">${whenLabel(u.date)}</span>
      </li>`).join('')
    : '<li class="empty">Henüz etkinlik yok. <a href="#planner">Takvimim</a> veya <a href="#courses">Ders Programım</a> sayfasından ekleyebilirsin.</li>';

  // Bugünün görevleri
  const sorted = sortTodos(todays);
  $('#homeTodos').innerHTML = sorted.length
    ? sorted.map(todoItemHTML).join('')
    : '<li class="empty">Bugün için görev yok. Yukarıdan hızlıca ekleyebilirsin ✨</li>';
}

$('#quickTodoForm').addEventListener('submit', e => {
  e.preventDefault();
  const text = new FormData(e.target).get('text').trim();
  if (!text) return;
  addTodo(text, 'medium', todayKey());
  e.target.reset();
});

/* ---------------------------------------------------------
   6) GÜNLÜK YAPILACAKLAR (TO-DO)
--------------------------------------------------------- */
let todoFilter = 'all';

function addTodo(text, priority, date) {
  state.todos.push({ id: uid(), text, priority, date: date || '', done: false, created: Date.now() });
  save('todos');
  refreshAll();
  toast('✅ Görev eklendi');
}
function sortTodos(list) {
  return [...list].sort((a, b) =>
    (a.done - b.done) ||
    (PRIORITY[a.priority].order - PRIORITY[b.priority].order) ||
    (a.date || '9999').localeCompare(b.date || '9999') ||
    (b.created - a.created));
}
function todoItemHTML(t) {
  const overdue = t.date && !t.done && dayDiff(parseKey(t.date)) < 0;
  return `
  <li class="todo prio-${t.priority} ${t.done ? 'done' : ''}" data-id="${t.id}">
    <label class="check" title="Tamamlandı olarak işaretle">
      <input type="checkbox" data-action="toggle" ${t.done ? 'checked' : ''} aria-label="Tamamlandı">
      <span class="box"></span>
    </label>
    <div class="todo-body">
      <span class="todo-text">${esc(t.text)}</span>
      <div class="todo-meta">
        <span class="badge badge-${t.priority}">${PRIORITY[t.priority].label}</span>
        ${t.date ? `<span class="date-chip ${overdue ? 'overdue' : ''}">📅 ${dateLabel(t.date)}${overdue ? ' • gecikmiş' : ''}</span>` : ''}
      </div>
    </div>
    <div class="item-actions">
      <button class="icon-btn" data-action="edit" title="Düzenle" aria-label="Düzenle">✏️</button>
      <button class="icon-btn" data-action="delete" title="Sil" aria-label="Sil">🗑️</button>
    </div>
  </li>`;
}
function renderTodos() {
  const tk = todayKey();
  let items = [...state.todos];
  if (todoFilter === 'today') items = items.filter(t => t.date === tk);
  else if (todoFilter === 'pending') items = items.filter(t => !t.done);
  else if (todoFilter === 'done') items = items.filter(t => t.done);
  items = sortTodos(items);

  $('#todoList').innerHTML = items.length
    ? items.map(todoItemHTML).join('')
    : '<li class="empty">Bu listede görev yok 🌙</li>';

  const doneCount = state.todos.filter(t => t.done).length;
  $('#todoCount').textContent = `${state.todos.length - doneCount} bekleyen • ${doneCount} tamamlandı`;
  $$('#todoFilters .chip').forEach(c => c.classList.toggle('active', c.dataset.filter === todoFilter));
}

function handleTodoAction(action, id) {
  const t = state.todos.find(x => x.id === id);
  if (!t) return;
  if (action === 'toggle') {
    t.done = !t.done;
    save('todos');
    refreshAll();
    if (t.done) toast('🎉 Harika, görev tamamlandı!');
  } else if (action === 'delete') {
    if (confirm('Bu görev silinsin mi?')) {
      state.todos = state.todos.filter(x => x.id !== id);
      save('todos');
      refreshAll();
    }
  } else if (action === 'edit') {
    openModal({
      title: '✏️ Görevi düzenle',
      fields: [
        { name: 'text', label: 'Görev', value: t.text, required: true, maxlength: 120 },
        { name: 'priority', label: 'Öncelik', type: 'select', value: t.priority, options: [['low', '🟢 Düşük'], ['medium', '🟡 Orta'], ['high', '🔴 Yüksek']] },
        { name: 'date', label: 'Tarih', type: 'date', value: t.date }
      ],
      onSave: d => {
        t.text = d.text.trim() || t.text;
        t.priority = d.priority;
        t.date = d.date;
        save('todos');
        refreshAll();
        toast('💾 Görev güncellendi');
      }
    });
  }
}
delegate($('#todoList'), handleTodoAction);
delegate($('#homeTodos'), handleTodoAction);

$('#todoForm').addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const text = fd.get('text').trim();
  if (!text) return;
  addTodo(text, fd.get('priority'), fd.get('date'));
  e.target.elements.text.value = '';
  e.target.elements.text.focus();
});
$('#todoFilters').addEventListener('click', e => {
  const c = e.target.closest('.chip');
  if (!c) return;
  todoFilter = c.dataset.filter;
  renderTodos();
});
$('#clearDone').addEventListener('click', () => {
  const n = state.todos.filter(t => t.done).length;
  if (!n) { toast('Temizlenecek tamamlanmış görev yok'); return; }
  if (confirm(`${n} tamamlanmış görev silinsin mi?`)) {
    state.todos = state.todos.filter(t => !t.done);
    save('todos');
    refreshAll();
  }
});

/* ---------------------------------------------------------
   7) HAFTALIK PLANLAYICI (TAKVİMİM)
--------------------------------------------------------- */
function renderPlanner() {
  const todayIdx = dayIndex(new Date());
  $('#plannerBoard').style.setProperty('--cols', 7);
  $('#plannerBoard').innerHTML = DAYS.map((name, d) => {
    const items = state.planner.filter(p => p.day === d).sort((a, b) => a.start.localeCompare(b.start));
    return `
    <div class="day-col ${d === todayIdx ? 'today' : ''}">
      <h4>${name} ${d === todayIdx ? '<span class="today-tag">Bugün</span>' : ''}</h4>
      ${items.length ? items.map(p => `
        <div class="slot type-${p.type}" data-id="${p.id}">
          <span class="slot-time">${p.start}${p.end ? ' – ' + p.end : ''}</span>
          <span class="slot-title">${TYPES[p.type] ? TYPES[p.type].icon : ''} ${esc(p.title)}</span>
          <span class="slot-sub">${TYPES[p.type] ? TYPES[p.type].label : ''}</span>
          <div class="slot-actions">
            <button class="icon-btn" data-action="edit" title="Düzenle" aria-label="Düzenle">✏️</button>
            <button class="icon-btn" data-action="delete" title="Sil" aria-label="Sil">🗑️</button>
          </div>
        </div>`).join('') : '<p class="day-empty">Plan yok 🌙</p>'}
    </div>`;
  }).join('');

  const studyMin = state.planner
    .filter(p => p.type === 'calisma' && p.end)
    .reduce((s, p) => s + Math.max(0, toMin(p.end) - toMin(p.start)), 0);
  $('#plannerSummary').textContent = `📖 Haftalık planlanan ders çalışma süresi: ${fmtDuration(studyMin)}  •  Planlar her hafta tekrar eder.`;
}

$('#plannerForm').addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const start = fd.get('start'), end = fd.get('end');
  if (end && end <= start) { toast('⚠️ Bitiş saati başlangıçtan sonra olmalı'); return; }
  state.planner.push({
    id: uid(), day: Number(fd.get('day')), start, end,
    title: fd.get('title').trim(), type: fd.get('type')
  });
  save('planner');
  e.target.elements.title.value = '';
  refreshAll();
  toast('📅 Plana eklendi');
});
delegate($('#plannerBoard'), (action, id) => {
  const p = state.planner.find(x => x.id === id);
  if (!p) return;
  if (action === 'delete') {
    if (confirm('Bu plan silinsin mi?')) {
      state.planner = state.planner.filter(x => x.id !== id);
      save('planner');
      refreshAll();
    }
  } else if (action === 'edit') {
    openModal({
      title: '✏️ Planı düzenle',
      fields: [
        { name: 'title', label: 'Başlık', value: p.title, required: true, maxlength: 80 },
        { name: 'day', label: 'Gün', type: 'select', value: p.day, options: DAYS.map((n, i) => [i, n]) },
        { name: 'start', label: 'Başlangıç', type: 'time', value: p.start, required: true },
        { name: 'end', label: 'Bitiş', type: 'time', value: p.end },
        { name: 'type', label: 'Tür', type: 'select', value: p.type, options: Object.entries(TYPES).map(([k, v]) => [k, `${v.icon} ${v.label}`]) }
      ],
      onSave: d => {
        if (d.end && d.end <= d.start) { toast('⚠️ Bitiş saati başlangıçtan sonra olmalı'); return; }
        Object.assign(p, { title: d.title.trim() || p.title, day: Number(d.day), start: d.start, end: d.end, type: d.type });
        save('planner');
        refreshAll();
        toast('💾 Plan güncellendi');
      }
    });
  }
});

/* ---------------------------------------------------------
   8) DERS PROGRAMI
--------------------------------------------------------- */
function renderCourses() {
  const hasWeekend = state.courses.some(c => c.day >= 5);
  const days = hasWeekend ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4];
  const board = $('#courseBoard');
  board.style.setProperty('--cols', days.length);
  const todayIdx = dayIndex(new Date());
  board.innerHTML = days.map(d => {
    const items = state.courses.filter(c => c.day === d).sort((a, b) => a.start.localeCompare(b.start));
    return `
    <div class="day-col ${d === todayIdx ? 'today' : ''}">
      <h4>${DAYS[d]} ${d === todayIdx ? '<span class="today-tag">Bugün</span>' : ''}</h4>
      ${items.length ? items.map(c => `
        <div class="slot course-slot" style="--c:${safeColor(c.color)}" data-id="${c.id}">
          <span class="slot-time">🕒 ${c.start} – ${c.end}</span>
          <span class="slot-title">${esc(c.name)}</span>
          ${c.room ? `<span class="slot-sub">🏫 ${esc(c.room)}</span>` : ''}
          ${c.instructor ? `<span class="slot-sub">👩‍🏫 ${esc(c.instructor)}</span>` : ''}
          <div class="slot-actions">
            <button class="icon-btn" data-action="edit" title="Düzenle" aria-label="Düzenle">✏️</button>
            <button class="icon-btn" data-action="delete" title="Sil" aria-label="Sil">🗑️</button>
          </div>
        </div>`).join('') : '<p class="day-empty">Ders yok 🎈</p>'}
    </div>`;
  }).join('');
}

$('#courseForm').addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const start = fd.get('start'), end = fd.get('end');
  if (end <= start) { toast('⚠️ Bitiş saati başlangıçtan sonra olmalı'); return; }
  state.courses.push({
    id: uid(), name: fd.get('name').trim(), day: Number(fd.get('day')), start, end,
    room: fd.get('room').trim(), instructor: fd.get('instructor').trim(), color: safeColor(fd.get('color'))
  });
  save('courses');
  e.target.elements.name.value = '';
  e.target.elements.room.value = '';
  e.target.elements.instructor.value = '';
  refreshAll();
  toast('📚 Ders eklendi');
});
delegate($('#courseBoard'), (action, id) => {
  const c = state.courses.find(x => x.id === id);
  if (!c) return;
  if (action === 'delete') {
    if (confirm('Bu ders silinsin mi?')) {
      state.courses = state.courses.filter(x => x.id !== id);
      save('courses');
      refreshAll();
    }
  } else if (action === 'edit') {
    openModal({
      title: '✏️ Dersi düzenle',
      fields: [
        { name: 'name', label: 'Ders adı', value: c.name, required: true, maxlength: 60 },
        { name: 'day', label: 'Gün', type: 'select', value: c.day, options: DAYS.map((n, i) => [i, n]) },
        { name: 'start', label: 'Başlangıç', type: 'time', value: c.start, required: true },
        { name: 'end', label: 'Bitiş', type: 'time', value: c.end, required: true },
        { name: 'room', label: 'Derslik', value: c.room, maxlength: 30 },
        { name: 'instructor', label: 'Öğretim görevlisi', value: c.instructor, maxlength: 60 },
        { name: 'color', label: 'Renk', type: 'color', value: safeColor(c.color) }
      ],
      onSave: d => {
        if (d.end <= d.start) { toast('⚠️ Bitiş saati başlangıçtan sonra olmalı'); return; }
        Object.assign(c, {
          name: d.name.trim() || c.name, day: Number(d.day), start: d.start, end: d.end,
          room: d.room.trim(), instructor: d.instructor.trim(), color: safeColor(d.color)
        });
        save('courses');
        refreshAll();
        toast('💾 Ders güncellendi');
      }
    });
  }
});

/* ---------------------------------------------------------
   9) NOT DEFTERİ
--------------------------------------------------------- */
function renderNotes() {
  const q = $('#noteSearch').value.trim().toLocaleLowerCase('tr-TR');
  let list = [...state.notes].sort((a, b) => b.updated - a.updated);
  if (q) list = list.filter(n => (n.title + ' ' + n.content).toLocaleLowerCase('tr-TR').includes(q));
  $('#noteGrid').innerHTML = list.length
    ? list.map(n => `
      <article class="note" style="--note:${NOTE_COLORS[n.color] || NOTE_COLORS.lila}" data-id="${n.id}">
        <h4>${esc(n.title)}</h4>
        <p>${esc(n.content)}</p>
        <div class="note-foot">
          <span>${new Date(n.updated).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          <div>
            <button class="icon-btn" data-action="edit" title="Düzenle" aria-label="Düzenle">✏️</button>
            <button class="icon-btn" data-action="delete" title="Sil" aria-label="Sil">🗑️</button>
          </div>
        </div>
      </article>`).join('')
    : `<p class="empty" style="grid-column:1/-1">${q ? 'Aramaya uygun not bulunamadı 🔍' : 'Henüz not yok. İlk notunu yukarıdan oluştur 📝'}</p>`;
}
$('#noteForm').addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  state.notes.push({
    id: uid(), title: fd.get('title').trim(), content: fd.get('content'),
    color: fd.get('color'), created: Date.now(), updated: Date.now()
  });
  save('notes');
  e.target.reset();
  refreshAll();
  toast('📝 Not kaydedildi');
});
$('#noteSearch').addEventListener('input', renderNotes);
delegate($('#noteGrid'), (action, id) => {
  const n = state.notes.find(x => x.id === id);
  if (!n) return;
  if (action === 'delete') {
    if (confirm('Bu not silinsin mi?')) {
      state.notes = state.notes.filter(x => x.id !== id);
      save('notes');
      refreshAll();
    }
  } else if (action === 'edit') {
    openModal({
      title: '✏️ Notu düzenle',
      fields: [
        { name: 'title', label: 'Başlık', value: n.title, required: true, maxlength: 80 },
        { name: 'content', label: 'Not', type: 'textarea', value: n.content },
        { name: 'color', label: 'Renk', type: 'select', value: n.color, options: Object.entries(NOTE_COLOR_LABELS) }
      ],
      onSave: d => {
        Object.assign(n, { title: d.title.trim() || n.title, content: d.content, color: d.color, updated: Date.now() });
        save('notes');
        refreshAll();
        toast('💾 Not güncellendi');
      }
    });
  }
});

/* ---------------------------------------------------------
   10) ALIŞKANLIK TAKİPÇİSİ
--------------------------------------------------------- */
let habitWeekOffset = 0;

function weekStart(offset) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - dayIndex(d) + offset * 7);
  return d;
}
function habitStreak(h) {
  const d = new Date();
  if (!h.log[todayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (h.log[todayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function renderHabits() {
  const start = weekStart(habitWeekOffset);
  const dates = [...Array(7)].map((_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const end = dates[6], tk = todayKey();
  $('#habitWeekLabel').textContent = `${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]} ${end.getFullYear()}`;

  if (!state.habits.length) {
    $('#habitTable').innerHTML = '<p class="empty">Henüz alışkanlık yok. Yukarıdan ilk alışkanlığını ekle 🌱</p>';
    $('#habitSummary').textContent = '';
    return;
  }

  const head = dates.map(d => `<th class="${todayKey(d) === tk ? 'today' : ''}">${DAYS_SHORT[dayIndex(d)]}<small>${d.getDate()}</small></th>`).join('');
  const rows = state.habits.map(h => {
    const cells = dates.map(d => {
      const key = todayKey(d), on = !!h.log[key];
      return `<td class="${key === tk ? 'today-col' : ''}"><button class="habit-cell ${on ? 'on' : ''}" data-action="habit-toggle" data-date="${key}" aria-pressed="${on}" aria-label="${esc(h.name)} - ${DAYS[dayIndex(d)]}">${on ? '✓' : ''}</button></td>`;
    }).join('');
    return `<tr data-id="${h.id}">
      <td>${esc(h.name)}</td>${cells}
      <td class="streak">🔥 ${habitStreak(h)} gün</td>
      <td><button class="icon-btn" data-action="edit" title="Düzenle" aria-label="Düzenle">✏️</button><button class="icon-btn" data-action="delete" title="Sil" aria-label="Sil">🗑️</button></td>
    </tr>`;
  }).join('');
  $('#habitTable').innerHTML = `<table class="habit-table"><thead><tr><th>Alışkanlık</th>${head}<th>Seri</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;

  const todayDone = state.habits.filter(h => h.log[tk]).length;
  let weekDone = 0;
  state.habits.forEach(h => dates.forEach(d => { if (h.log[todayKey(d)]) weekDone++; }));
  const rate = Math.round(weekDone / (state.habits.length * 7) * 100);
  $('#habitSummary').textContent = `Bugün: ${todayDone}/${state.habits.length} • Bu hafta: %${rate}`;
}
$('#habitForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = new FormData(e.target).get('name').trim();
  if (!name) return;
  state.habits.push({ id: uid(), name, log: {} });
  save('habits');
  e.target.reset();
  refreshAll();
  toast('🌱 Alışkanlık eklendi');
});
$('#habitPrev').addEventListener('click', () => { habitWeekOffset--; renderHabits(); });
$('#habitNext').addEventListener('click', () => { habitWeekOffset++; renderHabits(); });
$('#habitToday').addEventListener('click', () => { habitWeekOffset = 0; renderHabits(); });
delegate($('#habitTable'), (action, id, el) => {
  const h = state.habits.find(x => x.id === id);
  if (!h) return;
  if (action === 'habit-toggle') {
    const key = el.dataset.date;
    if (h.log[key]) delete h.log[key]; else h.log[key] = true;
    save('habits');
    renderHabits();
  } else if (action === 'delete') {
    if (confirm(`"${h.name}" alışkanlığı silinsin mi?`)) {
      state.habits = state.habits.filter(x => x.id !== id);
      save('habits');
      renderHabits();
    }
  } else if (action === 'edit') {
    openModal({
      title: '✏️ Alışkanlığı düzenle',
      fields: [{ name: 'name', label: 'Alışkanlık', value: h.name, required: true, maxlength: 50 }],
      onSave: d => { h.name = d.name.trim() || h.name; save('habits'); renderHabits(); }
    });
  }
});

/* ---------------------------------------------------------
   11) HEDEFLERİM
--------------------------------------------------------- */
function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}
function renderGoals() {
  if (!state.goals.length) {
    $('#goalList').innerHTML = '<div class="card empty">Henüz hedef yok. Aylık hedeflerini yukarıdan ekle 🎯</div>';
    return;
  }
  const months = [...new Set(state.goals.map(g => g.month))].sort().reverse();
  $('#goalList').innerHTML = months.map(m => `
    <div class="goal-group">
      <h3 class="goal-month">📆 ${monthLabel(m)}</h3>
      <div class="goal-grid">
        ${state.goals.filter(g => g.month === m).map(g => `
          <div class="card goal ${g.progress >= 100 ? 'complete' : ''}" data-id="${g.id}">
            <div class="goal-top">
              <strong>${g.progress >= 100 ? '🎉 ' : '🎯 '}${esc(g.title)}</strong>
              <div>
                <button class="icon-btn" data-action="edit" title="Düzenle" aria-label="Düzenle">✏️</button>
                <button class="icon-btn" data-action="delete" title="Sil" aria-label="Sil">🗑️</button>
              </div>
            </div>
            <div class="progress"><span style="width:${g.progress}%"></span></div>
            <input type="range" min="0" max="100" step="5" value="${g.progress}" data-role="range" aria-label="İlerleme">
            <div class="goal-pct"><span>İlerleme</span><strong>%${g.progress}</strong></div>
          </div>`).join('')}
      </div>
    </div>`).join('');
}
$('#goalForm').addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  state.goals.push({ id: uid(), title: fd.get('title').trim(), month: fd.get('month'), progress: 0, created: Date.now() });
  save('goals');
  e.target.elements.title.value = '';
  refreshAll();
  toast('🎯 Hedef eklendi');
});
delegate($('#goalList'), (action, id) => {
  const g = state.goals.find(x => x.id === id);
  if (!g) return;
  if (action === 'delete') {
    if (confirm('Bu hedef silinsin mi?')) {
      state.goals = state.goals.filter(x => x.id !== id);
      save('goals');
      renderGoals();
    }
  } else if (action === 'edit') {
    openModal({
      title: '✏️ Hedefi düzenle',
      fields: [
        { name: 'title', label: 'Hedef', value: g.title, required: true, maxlength: 100 },
        { name: 'month', label: 'Ay', type: 'month', value: g.month, required: true },
        { name: 'progress', label: 'İlerleme (%)', type: 'number', value: g.progress }
      ],
      onSave: d => {
        g.title = d.title.trim() || g.title;
        g.month = d.month || g.month;
        g.progress = Math.min(100, Math.max(0, Math.round(Number(d.progress) || 0)));
        save('goals');
        renderGoals();
      }
    });
  }
});
// Kaydırıcı: sürüklerken anlık görüntü, bırakınca kaydet
$('#goalList').addEventListener('input', e => {
  if (!e.target.matches('[data-role="range"]')) return;
  const card = e.target.closest('.goal');
  card.querySelector('.progress > span').style.width = e.target.value + '%';
  card.querySelector('.goal-pct strong').textContent = '%' + e.target.value;
});
$('#goalList').addEventListener('change', e => {
  if (!e.target.matches('[data-role="range"]')) return;
  const g = state.goals.find(x => x.id === e.target.closest('.goal').dataset.id);
  if (!g) return;
  g.progress = Number(e.target.value);
  save('goals');
  renderGoals();
  if (g.progress >= 100) toast('🎉 Hedefini tamamladın, tebrikler!');
});

/* ---------------------------------------------------------
   12) VİZYON PANOSU (DİLEK PANOSU)
--------------------------------------------------------- */
function renderVision() {
  const now = new Date();
  const target = now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear();
  $('#visionTitle').textContent = `✨ ${target} Vizyon Panosu`;

  $('#visionWall').innerHTML = state.vision.length
    ? state.vision.map((v, i) => `
      <figure class="vision-item ${v.src ? '' : 'wish'}" data-id="${v.id}"
        style="--rot:${((i % 5) - 2) * 1.3}deg; --sticky:${STICKY_COLORS[i % STICKY_COLORS.length]}">
        <button class="vision-del" data-action="delete" title="Sil" aria-label="Sil">✕</button>
        ${v.src ? `<img src="${esc(v.src)}" alt="${esc(v.caption || 'Vizyon panosu görseli')}" data-action="zoom" loading="lazy">` : ''}
        ${v.caption ? `<figcaption class="vision-cap">${esc(v.caption)}</figcaption>` : ''}
      </figure>`).join('')
    : '<p class="empty">Panon henüz boş. Hayalini kurduğun şeylerin fotoğraflarını ekle ve yeni yıla ilham dolu gir! 🌠</p>';
}

function fileToDataURL(file, maxSize = 720, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

$('#visionForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const files = [...form.elements.file.files];
  const url = form.elements.url.value.trim();
  const caption = form.elements.caption.value.trim();

  if (!files.length && !url && !caption) { toast('⚠️ Bir fotoğraf, bağlantı veya dilek yaz'); return; }
  if (url && !/^https?:\/\//i.test(url)) { toast('⚠️ Bağlantı http:// veya https:// ile başlamalı'); return; }

  const newItems = [];
  try {
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue;
      newItems.push({ id: uid(), src: await fileToDataURL(f), caption: files.length === 1 ? caption : '', created: Date.now() });
    }
  } catch (err) {
    toast('⚠️ Fotoğraf okunamadı, başka bir dosya dene');
    return;
  }
  if (url) newItems.push({ id: uid(), src: url, caption, created: Date.now() });
  if (!files.length && !url && caption) newItems.push({ id: uid(), src: '', caption, created: Date.now() });

  if (!newItems.length) { toast('⚠️ Geçerli bir görsel seçilmedi'); return; }

  const before = state.vision;
  state.vision = [...newItems.reverse(), ...state.vision];
  if (!save('vision')) { state.vision = before; return; }
  form.reset();
  renderVision();
  toast('📌 Panoya eklendi ✨');
});

delegate($('#visionWall'), (action, id, el) => {
  if (action === 'delete') {
    if (confirm('Bu öğe panodan kaldırılsın mı?')) {
      state.vision = state.vision.filter(x => x.id !== id);
      save('vision');
      renderVision();
    }
  } else if (action === 'zoom') {
    $('#lightboxImg').src = el.src;
    $('#lightbox').hidden = false;
  }
});
// Yüklenemeyen görseller için uyarı
$('#visionWall').addEventListener('error', e => {
  if (e.target.tagName === 'IMG') {
    e.target.classList.add('img-error');
    e.target.alt = 'Görsel yüklenemedi';
  }
}, true);
$('#lightbox').addEventListener('click', () => { $('#lightbox').hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#lightbox').hidden = true; });

/* ---------------------------------------------------------
   13) POMODORO SAYACI
--------------------------------------------------------- */
const RING_C = 2 * Math.PI * 90;
const MODE_LABELS = { work: 'Odaklanma zamanı 📚', short: 'Kısa mola ☕', long: 'Uzun mola 🌴' };
const pomo = { mode: 'work', running: false, remaining: pomoSettings.work * 60, total: pomoSettings.work * 60, endAt: 0, timer: null, cycle: 0, segStart: 0, segLimit: 0 };
let audioCtx = null;

function getAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { audioCtx = null; }
  return audioCtx;
}
function beep() {
  const ctx = getAudio();
  if (!ctx) return;
  [0, 0.35, 0.7].forEach(t => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 880;
    g.gain.value = 0.18;
    o.connect(g); g.connect(ctx.destination);
    o.start(ctx.currentTime + t);
    o.stop(ctx.currentTime + t + 0.22);
  });
}

function pomoRecord() {
  const tk = todayKey();
  if (!state.pomo[tk]) state.pomo[tk] = { sessions: 0, seconds: 0 };
  return state.pomo[tk];
}
function addFocus(seconds) {
  if (seconds <= 0) return;
  pomoRecord().seconds += Math.round(seconds);
  save('pomo');
  renderPomoStats();
  renderHome();
}
function accountElapsed() {
  if (pomo.running && pomo.mode === 'work') {
    addFocus(Math.min((Date.now() - pomo.segStart) / 1000, pomo.segLimit));
  }
}
function renderPomoStats() {
  const rec = state.pomo[todayKey()] || { sessions: 0, seconds: 0 };
  $('#pomoSessions').textContent = rec.sessions;
  $('#pomoFocus').textContent = fmtDuration(Math.round(rec.seconds / 60));
  $('#pomoCycle').textContent = `${pomo.cycle % 4}/4`;
}
function updatePomoUI() {
  const r = pomo.remaining;
  const time = `${pad(Math.floor(r / 60))}:${pad(r % 60)}`;
  $('#pomoTime').textContent = time;
  $('#pomoLabel').textContent = MODE_LABELS[pomo.mode];
  const ring = $('#pomoRing');
  ring.style.strokeDasharray = RING_C;
  ring.style.strokeDashoffset = RING_C * (1 - (pomo.total ? r / pomo.total : 0));
  $$('#pomoTabs .chip').forEach(c => c.classList.toggle('active', c.dataset.mode === pomo.mode));
  $('#pomoStart').textContent = pomo.running ? '⏸️ Duraklat' : (r < pomo.total ? '▶️ Devam Et' : '▶️ Başlat');
  const mini = $('#miniPomo');
  mini.hidden = !pomo.running;
  mini.textContent = `⏱️ ${time}`;
  document.title = pomo.running ? `${time} • MyDay` : 'MyDay – Dijital Ajandam';
  renderPomoStats();
}
function setMode(mode) {
  pausePomo();
  pomo.mode = mode;
  pomo.total = pomo.remaining = pomoSettings[mode] * 60;
  updatePomoUI();
}
function startPomo() {
  if (pomo.running) return;
  getAudio(); // tarayıcı ses iznini kullanıcı tıklamasıyla al
  pomo.running = true;
  pomo.endAt = Date.now() + pomo.remaining * 1000;
  pomo.segStart = Date.now();
  pomo.segLimit = pomo.remaining;
  pomo.timer = setInterval(pomoTick, 250);
  updatePomoUI();
}
function pausePomo() {
  if (!pomo.running) return;
  accountElapsed();
  clearInterval(pomo.timer);
  pomo.remaining = Math.max(0, Math.round((pomo.endAt - Date.now()) / 1000));
  pomo.running = false;
  updatePomoUI();
}
function pomoTick() {
  const rem = Math.max(0, Math.ceil((pomo.endAt - Date.now()) / 1000));
  if (rem !== pomo.remaining) { pomo.remaining = rem; updatePomoUI(); }
  if (rem <= 0) completePomo();
}
function completePomo() {
  clearInterval(pomo.timer);
  const wasWork = pomo.mode === 'work';
  if (wasWork) {
    addFocus(pomo.segLimit);
    pomoRecord().sessions++;
    save('pomo');
    pomo.cycle++;
  }
  pomo.running = false;
  beep();
  const next = wasWork ? (pomo.cycle % 4 === 0 ? 'long' : 'short') : 'work';
  toast(wasWork ? '🎉 Seans tamamlandı! Mola zamanı.' : '⏰ Mola bitti, çalışmaya devam!');
  setMode(next);
  renderHome();
}
function resetPomo() {
  pausePomo();
  pomo.remaining = pomo.total;
  updatePomoUI();
}

$('#pomoStart').addEventListener('click', () => (pomo.running ? pausePomo() : startPomo()));
$('#pomoReset').addEventListener('click', resetPomo);
$('#pomoSkip').addEventListener('click', () => {
  const next = pomo.mode === 'work' ? (pomo.cycle % 4 === 3 ? 'long' : 'short') : 'work';
  if (pomo.mode === 'work') pomo.cycle++;
  setMode(next);
});
$('#pomoTabs').addEventListener('click', e => {
  const c = e.target.closest('.chip');
  if (c) setMode(c.dataset.mode);
});
[['pomoWork', 'work', 180], ['pomoShort', 'short', 60], ['pomoLong', 'long', 90]].forEach(([id, key, max]) => {
  const input = $('#' + id);
  input.value = pomoSettings[key];
  input.addEventListener('change', () => {
    let v = Math.round(Number(input.value));
    if (!v || v < 1) v = pomoSettings[key];
    v = Math.min(max, v);
    input.value = v;
    pomoSettings[key] = v;
    Store.set('pomoSettings', pomoSettings);
    if (!pomo.running && pomo.mode === key) {
      pomo.total = pomo.remaining = v * 60;
      updatePomoUI();
    }
    toast('⚙️ Süre güncellendi');
  });
});

/* ---------------------------------------------------------
   14) YEDEKLE / GERİ YÜKLE
--------------------------------------------------------- */
const BACKUP_KEYS = ['name', 'theme', 'todos', 'planner', 'courses', 'notes', 'habits', 'goals', 'vision', 'pomo', 'pomoSettings'];
$('#exportBtn').addEventListener('click', () => {
  const data = { app: 'MyDay', exported: new Date().toISOString() };
  BACKUP_KEYS.forEach(k => { data[k] = Store.get(k, null); });
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `myday-yedek-${todayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('⬇️ Yedek indirildi');
});
$('#importBtn').addEventListener('click', () => $('#importFile').click());
$('#importFile').addEventListener('change', e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data.app !== 'MyDay') throw new Error('yanlış dosya');
      if (!confirm('Mevcut verilerin yedekteki verilerle değiştirilecek. Devam edilsin mi?')) return;
      BACKUP_KEYS.forEach(k => { if (data[k] !== null && data[k] !== undefined) Store.set(k, data[k]); });
      location.reload();
    } catch (err) {
      toast('⚠️ Geçersiz yedek dosyası');
    }
  };
  reader.readAsText(file);
});

/* ---------------------------------------------------------
   15) YILDIZLI GALAXY ARKA PLAN
--------------------------------------------------------- */
(function starfield() {
  const canvas = $('#stars');
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, stars = [], shooting = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(240, Math.floor(w * h / 6500));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.4 + 0.25,
      a: Math.random(), s: Math.random() * 0.018 + 0.004,
      d: Math.random() < 0.5 ? 1 : -1,
      hue: Math.random() < 0.25 ? 330 : (Math.random() < 0.5 ? 265 : 215)
    }));
    drawFrame(false);
  }
  function drawFrame(animate) {
    ctx.clearRect(0, 0, w, h);
    stars.forEach(s => {
      if (animate) {
        s.a += s.s * s.d;
        if (s.a >= 1) { s.a = 1; s.d = -1; }
        if (s.a <= 0.15) { s.a = 0.15; s.d = 1; }
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${s.hue}, 85%, 92%, ${s.a})`;
      ctx.fill();
    });
    if (!animate) return;
    if (Math.random() < 0.005 && shooting.length < 2) {
      shooting.push({ x: Math.random() * w * 0.8 + w * 0.2, y: Math.random() * h * 0.35, vx: -7 - Math.random() * 4, vy: 3.5 + Math.random() * 2, life: 1 });
    }
    shooting = shooting.filter(s => s.life > 0);
    shooting.forEach(s => {
      const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 8, s.y - s.vy * 8);
      g.addColorStop(0, `rgba(255,255,255,${s.life})`);
      g.addColorStop(1, 'rgba(244,194,194,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 8, s.y - s.vy * 8);
      ctx.stroke();
      s.x += s.vx; s.y += s.vy; s.life -= 0.018;
    });
  }
  function loop() {
    if (document.documentElement.dataset.theme !== 'light' && !document.hidden) drawFrame(true);
    requestAnimationFrame(loop);
  }
  window.addEventListener('resize', resize);
  resize();
  if (!reduce) requestAnimationFrame(loop);
})();

/* ---------------------------------------------------------
   16) BAŞLATMA
--------------------------------------------------------- */
function refreshAll() {
  renderHome();
  renderTodos();
  renderPlanner();
  renderCourses();
  renderNotes();
  renderHabits();
  renderGoals();
}

(function init() {
  applyTheme();
  $('#todoDate').value = todayKey();
  $('#goalMonth').value = todayKey().slice(0, 7);
  $('#plannerDay').value = String(dayIndex(new Date()));
  renderQuote();
  refreshAll();
  renderVision();
  updatePomoUI();
  tickClock();
  setInterval(tickClock, 1000);
  showPage(location.hash.slice(1) || 'home');

  // İlk ziyarette ismini sor
  if (!state.name && !Store.get('nameAsked', false)) {
    Store.set('nameAsked', true);
    askName(true);
  }
})();