const STORAGE_KEY = 'weekly_schedule_v2';
let data = loadData();
const daysUA = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', "П'ятниця", 'Субота', 'Неділя'];
const dayIcons = ['📅', '🌞', '🌤️', '🌦️', '🌧️', '🌈', '🌙'];

const weekEl = document.getElementById('week');
const addBtn = document.getElementById('addBtn');
const modalBack = document.getElementById('modalBack');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const daySelect = document.getElementById('daySelect');
const timeInput = document.getElementById('timeInput');
const titleInput = document.getElementById('titleInput');
const descInput = document.getElementById('descInput');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const fileInput = document.getElementById('fileInput');
const clearBtn = document.getElementById('clearBtn');
const search = document.getElementById('search');
const weekRange = document.getElementById('weekRange');
const themeSwitch = document.getElementById('themeSwitch');

let editContext = null;

function renderWeek(filter = '') {
    weekEl.innerHTML = '';
    for (let i = 0; i < 7; i++) {
        const card = document.createElement('div'); card.className = 'day';
        const h = document.createElement('h3'); h.textContent = dayIcons[i] + ' ' + daysUA[i];
        card.appendChild(h);

        const items = data[i].slice().filter(it => {
            if (!filter) return true;
            const s = ((it.title || '') + ' ' + (it.desc || '')).toLowerCase();
            return s.includes(filter.toLowerCase());
        }).sort((a, b) => (a.time || '') > (b.time || '') ? 1 : -1);

        items.forEach(it => {
            const div = document.createElement('div'); div.className = 'item';
            div.style.borderLeft = '4px solid ' + getEventColor(it.title || '');
            div.style.color = getEventColor(it.title || '');
            div.style.background = 'rgba(37,99,235,0.05)';
            const left = document.createElement('div');
            const title = document.createElement('div'); title.style.fontWeight = '600';
            title.textContent = (it.time ? it.time + ' — ' : '') + it.title;
            const meta = document.createElement('div'); meta.className = 'meta'; meta.textContent = it.desc || '';
            left.appendChild(title); left.appendChild(meta);

            const actions = document.createElement('div');
            const editBtn = document.createElement('button'); editBtn.textContent = '✏️'; editBtn.title = 'Редагувати';
            editBtn.style.padding = '6px'; editBtn.onclick = () => openEdit(i, it.id);
            const delBtn = document.createElement('button'); delBtn.textContent = '🗑️'; delBtn.title = 'Видалити';
            delBtn.style.padding = '6px'; delBtn.onclick = () => deleteItem(i, it.id);
            actions.appendChild(editBtn); actions.appendChild(delBtn);

            div.appendChild(left); div.appendChild(actions);
            card.appendChild(div);
        });

        weekEl.appendChild(card);
    }
    updateWeekRange();
    updateWeekProgress();
}

function openAdd(dayIndex = 0) {
    editContext = null;
    document.getElementById('modalTitle').textContent = 'Додати подію';
    daySelect.value = dayIndex;
    timeInput.value = '';
    titleInput.value = '';
    descInput.value = '';
    showModal();
}

function openEdit(dayIndex, id) {
    const it = data[dayIndex].find(x => x.id === id);
    if (!it) return;
    editContext = { dayIndex, id };
    document.getElementById('modalTitle').textContent = 'Редагувати подію';
    daySelect.value = dayIndex;
    timeInput.value = it.time || '';
    titleInput.value = it.title || '';
    descInput.value = it.desc || '';
    showModal();
}

function showModal() { modalBack.style.display = 'flex'; modalBack.setAttribute('aria-hidden', 'false'); }
function hideModal() { modalBack.style.display = 'none'; modalBack.setAttribute('aria-hidden', 'true'); }

saveBtn.addEventListener('click', () => {
    const dayIndex = parseInt(daySelect.value, 10);
    const time = timeInput.value;
    const title = titleInput.value.trim();
    const desc = descInput.value.trim();
    if (!title) { alert('Введіть назву події.'); return; }

    if (editContext) {
        const arr = data[editContext.dayIndex];
        const item = arr.find(x => x.id === editContext.id);
        if (item) {
            item.title = title; item.desc = desc; item.time = time;
            if (editContext.dayIndex !== dayIndex) {
                data[editContext.dayIndex] = data[editContext.dayIndex].filter(x => x.id !== editContext.id);
                data[dayIndex].push(item);
            }
        }
    } else {
        const item = { id: cryptoId(), time, title, desc };
        data[dayIndex].push(item);
    }

    saveData(); renderWeek(search.value); hideModal();
});

cancelBtn.addEventListener('click', hideModal);
modalBack.addEventListener('click', (e) => { if (e.target === modalBack) hideModal(); });

function deleteItem(dayIndex, id) {
    if (!confirm('Видалити подію?')) return;
    data[dayIndex] = data[dayIndex].filter(x => x.id !== id);
    saveData(); renderWeek(search.value);
}

function saveData() { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
function loadData() {
    try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return JSON.parse(raw); } catch (e) { }
    return [[], [], [], [], [], [], []];
}
function cryptoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

exportBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'weekly_schedule.json';
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
});

importBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const parsed = JSON.parse(reader.result);
            if (Array.isArray(parsed) && parsed.length === 7) {
                if (confirm('Імпортувати дані та замінити поточний розклад?')) { data = parsed; saveData(); renderWeek(); }
            } else alert('Невірний формат: очікується масив з 7 днів.');
        } catch (err) { alert('Не вдалося зчитати файл. Перевірте JSON.'); }
    };
    reader.readAsText(f); fileInput.value = '';
});

clearBtn.addEventListener('click', () => {
    if (confirm('Очистити всі події цього тижня?')) { data = [[], [], [], [], [], [], []]; saveData(); renderWeek(); }
});

search.addEventListener('input', () => renderWeek(search.value));

function updateWeekRange() {
    const now = new Date();
    const day = now.getDay();
    const monday = new Date(now);
    const delta = (day === 0) ? -6 : 1 - day;
    monday.setDate(now.getDate() + delta);
    const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
    weekRange.textContent = formatDate(monday) + ' — ' + formatDate(sunday);
}
function formatDate(d) { return d.getDate() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); }

document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        const today = new Date();
        const idx = today.getDay() === 0 ? 6 : today.getDay() - 1;
        openAdd(idx);
    }
});

addBtn.addEventListener('click', () => openAdd());

// Цветовая индикация типов событий
// Для примера: если в названии есть "зустріч" — синий, "задача" — зеленый, "відпочинок" — оранжевий
function getEventColor(title) {
    const t = title.toLowerCase();
    if (t.includes('зустріч')) return '#2563eb';
    if (t.includes('задача')) return '#22c55e';
    if (t.includes('відпочинок')) return '#f59e42';
    return '#6b7280';
}

function updateWeekProgress() {
    let total = 0;
    for (let i = 0; i < 7; i++) total += data[i].length;
    const percent = Math.min(100, Math.round(total / 21 * 100));
    document.getElementById('weekProgress').innerHTML = `<div style="height:100%;width:${percent}%;background:#2563eb;"></div>`;
}

renderWeek();

// Переключение темы
themeSwitch.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark');
    themeSwitch.textContent = isDark ? '☀️' : '🌙';
    saveData();
});

// Логика для контекстного меню
const settingsIcon = document.getElementById('settingsIcon');
const settingsDropdown = document.getElementById('settingsDropdown');
settingsIcon.addEventListener('click', (e) => {
    e.stopPropagation();
    settingsDropdown.classList.toggle('active');
});
document.addEventListener('click', (e) => {
    if (!settingsIcon.contains(e.target) && !settingsDropdown.contains(e.target)) {
        settingsDropdown.classList.remove('active');
    }
});
// Переносим обработчики
const themeSwitchMenu = document.getElementById('themeSwitchMenu');
themeSwitchMenu.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    themeSwitchMenu.textContent = document.body.classList.contains('dark') ? 'Змінити тему (☀️)' : 'Змінити тему (🌙)';
    settingsDropdown.classList.remove('active');
});
document.getElementById('exportBtnMenu').addEventListener('click', () => {
    exportBtn.click();
    settingsDropdown.classList.remove('active');
});
document.getElementById('importBtnMenu').addEventListener('click', () => {
    importBtn.click();
    settingsDropdown.classList.remove('active');
});
document.getElementById('clearBtnMenu').addEventListener('click', () => {
    clearBtn.click();
    settingsDropdown.classList.remove('active');
});