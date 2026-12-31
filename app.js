/* Week 02 - Smart Study & Task Dashboard (functional)
ES6+ | DOM events | arrays map/filter | CRUD | localStorage
fetch/HTTP via a SECURE PROXY (never an API key in frontend code) */
'use strict';
/* ---------- Config: change only the proxy URL, NEVER paste a key here ---------- */
const AI_PROXY_URL = '/api/ai/chat'; // instructor-provided secure proxy
/* ---------- DOM hooks (the Week 01 ids are reused on purpose) ---------- */
const $ = (s) => document.querySelector(s);
const form = $('#task-form');
const nameInput = $('#task-name');
const dueInput = $('#due-date');
const priorityInput = $('#priority');
const submitBtn = $('#submit-btn');
const formHeading = $('#form-heading');
const cancelEditBtn = $('#cancel-edit');
const taskList = $('#task-list');
const emptyState = $('#empty-state');
const searchInput = $('#search-input');
const priorityFilter = $('#priority-filter');
const notesBox = $('#study-notes');
const notesStatus = $('#notes-status');
/* ---------- State + localStorage ---------- */
const TASKS_KEY = 'sst_tasks_v2';
const NOTES_KEY = 'sst_notes_v2';
const seedTasks = () => ([
{ id: crypto.randomUUID(), title: 'Read ES6+ concepts', due: '2026-12-30', priority: 'Medium',
done: true },
{ id: crypto.randomUUID(), title: 'Build CRUD for tasks', due: '2026-12-31', priority: 'High',
done: false },
{ id: crypto.randomUUID(), title: 'Integrate AI (summary/quiz/plan)', due: '2026-12-31',
priority: 'Medium', done: false },
{ id: crypto.randomUUID(), title: 'Deploy to GitHub Pages', due: '2026-12-31', priority: 'Low',
done: true },
]);
function loadTasks() {
try {
const raw = localStorage.getItem(TASKS_KEY);
if (!raw) return seedTasks(); // first run: helpful examples
const parsed = JSON.parse(raw);
return Array.isArray(parsed) ? parsed : [];
} catch {
return []; // corrupted storage -> start clean
}
}
function saveTasks() {
localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}
let tasks = loadTasks();
let editingId = null; // null = adding, otherwise the id being edited
let statusFilter = 'all'; // 'all' | 'pending' | 'completed'
let aiMode = 'summary'; // 'summary' | 'quiz' | 'study-plan'
/* ---------- Filtering: one place, array.filter() ---------- */
function visibleTasks() {
const q = searchInput.value.trim().toLowerCase();
return tasks.filter((t) => {
const okStatus = statusFilter === 'all' || (statusFilter === 'completed' ? t.done : !t.done);
const okPriority = priorityFilter.value === 'all' || t.priority === priorityFilter.value;
const okSearch = !q || t.title.toLowerCase().includes(q);
return okStatus && okPriority && okSearch;
});
}
/* ---------- Render: state -> DOM (rebuilt on every change) ---------- */
const priorityBadge = { High: 'b-high', Medium: 'b-med', Low: 'b-low' };
function renderTasks() {
const list = visibleTasks();
taskList.innerHTML = '';
list.forEach((task) => {
const li = document.createElement('li');
li.className = 'task' + (task.done ? ' done' : '');
const checkbox = document.createElement('input');
checkbox.type = 'checkbox';
checkbox.checked = task.done;
checkbox.setAttribute('aria-label', `Mark "${task.title}" ${task.done ? 'pending' :
'completed'}`);
checkbox.addEventListener('change', () => toggleTask(task.id));
const body = document.createElement('div');
body.className = 't';
const title = document.createElement('b');
title.textContent = task.title; // textContent, never innerHTML with user text
const meta = document.createElement('small');
meta.textContent = `📅 Due: ${task.due || '—'}`;
body.append(title, meta);
const badge = document.createElement('span');
badge.className = 'badge ' + (task.done ? 'b-done' : priorityBadge[task.priority] || 'bmed');
badge.textContent = task.done ? 'Completed' : task.priority;
const editBtn = document.createElement('button');
editBtn.type = 'button'; editBtn.className = 'icon-btn'; editBtn.textContent = '✏️';
editBtn.setAttribute('aria-label', `Edit ${task.title}`);
editBtn.addEventListener('click', () => startEdit(task.id));
const delBtn = document.createElement('button');
delBtn.type = 'button'; delBtn.className = 'icon-btn'; delBtn.textContent = '🗑️';
delBtn.setAttribute('aria-label', `Delete ${task.title}`);
delBtn.addEventListener('click', () => deleteTask(task.id));
li.append(checkbox, body, badge, editBtn, delBtn);
taskList.appendChild(li);
});
emptyState.hidden = list.length !== 0;
renderProgress();
}
/* ---------- Progress: donut + priority bars computed from the same state ---------- */
function renderProgress() {
const total = tasks.length;
const done = tasks.filter((t) => t.done).length;
const pct = total ? Math.round((done / total) * 100) : 0;
$('#task-count').textContent = total;
$('#count-all').textContent = total;
$('#count-pending').textContent = total - done;
$('#count-completed').textContent = done;
$('#legend-completed').textContent = done;
$('#legend-pending').textContent = total - done;
$('#legend-total').textContent = total;
$('#progress-percent').textContent = `${pct}%`;
$('#progress-text').textContent = `${done} of ${total} tasks completed`;
$('#progress-donut').style.background =
`conic-gradient(#16a34a 0% ${pct}%, #dbeafe ${pct}% 100%)`;
const pending = tasks.filter((t) => !t.done);
const byPriority = (p) => pending.filter((t) => t.priority === p).length;
const max = Math.max(1, byPriority('High'), byPriority('Medium'), byPriority('Low'));
for (const p of ['High', 'Medium', 'Low']) {
const n = byPriority(p);
$(`#num-${p.toLowerCase()}`).textContent = n;
$(`#bar-${p.toLowerCase()}`).style.width = `${(n / max) * 100}%`;
}
}
/* ---------- CRUD ---------- */
form.addEventListener('submit', (event) => {
event.preventDefault(); // stop the Week 01 page reload!
const task = {
id: editingId ?? crypto.randomUUID(),
title: nameInput.value.trim(),
due: dueInput.value,
priority: priorityInput.value,
done: tasks.find((t) => t.id === editingId)?.done ?? false,
};
if (!task.title || !task.due) return; // required validation already helps
tasks = editingId
? tasks.map((t) => (t.id === editingId ? task : t)) // UPDATE
: [task, ...tasks]; // CREATE
saveTasks(); // persistence
resetForm();
renderTasks();
});
function toggleTask(id) {
tasks = tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
saveTasks(); renderTasks();
}
function deleteTask(id) {
const task = tasks.find((t) => t.id === id);
if (task && confirm(`Delete "${task.title}"?`)) {
tasks = tasks.filter((t) => t.id !== id); // DELETE
saveTasks(); renderTasks();
}
}
function startEdit(id) {
const task = tasks.find((t) => t.id === id);
if (!task) return;
editingId = id;
nameInput.value = task.title;
dueInput.value = task.due;
priorityInput.value = task.priority;
formHeading.textContent = 'Edit Task';
submitBtn.textContent = 'Save Changes';
cancelEditBtn.hidden = false;
}
function resetForm() {
editingId = null;
form.reset();
priorityInput.value = 'Medium';
formHeading.textContent = 'Add New Task';
submitBtn.textContent = 'Add Task';
cancelEditBtn.hidden = true;
}
cancelEditBtn.addEventListener('click', resetForm);
/* ---------- Filters ---------- */
document.querySelectorAll('.tabs .tab[data-filter]').forEach((btn) => {
btn.addEventListener('click', () => {
document.querySelectorAll('.tabs .tab[data-filter]').forEach((b) =>
b.classList.remove('active'));
btn.classList.add('active');
statusFilter = btn.dataset.filter;
renderTasks();
});
});
priorityFilter.addEventListener('change', renderTasks);
searchInput.addEventListener('input', renderTasks);
/* ---------- Notes: save / clear / restore from localStorage ---------- */
function loadNotes() {
notesBox.value = localStorage.getItem(NOTES_KEY) || '';
}
$('#save-notes').addEventListener('click', () => {
localStorage.setItem(NOTES_KEY, notesBox.value);
notesStatus.textContent = '✅ Notes saved (localStorage)';
});
$('#clear-notes').addEventListener('click', () => {
notesBox.value = '';
localStorage.removeItem(NOTES_KEY);
notesStatus.textContent = 'Notes cleared. Type and Save Notes to store them again.';
});
/* ---------- AI assistant via secure proxy (with labelled demo fallback) ---------- */
const modePrompts = {
summary: (notes, ask) => ask || `Create a short summary of my notes:\n${notes}`,
quiz: (notes, ask) => ask || `Create 3 quiz questions from my notes:\n${notes}`,
'study-plan': (notes, ask) => ask || `Create a simple study plan from my notes:\n${notes}`,
};
const modeTitles = { summary: '✨ Summary', quiz: '❓ Quiz', 'study-plan': '🗓️ Study Plan' };
document.querySelectorAll('.ai-tabs .tab').forEach((btn) => {
btn.addEventListener('click', () => {
document.querySelectorAll('.ai-tabs .tab').forEach((b) => b.classList.remove('active'));
btn.classList.add('active');
aiMode = btn.dataset.mode;
$('#ai-output-title').textContent = modeTitles[aiMode];
});
});
/* Demo fallback ONLY for offline/file:// practice — clearly labelled, no fake "AI" claim */
function demoFallback(notes) {
const clean = notes.replace(/\s+/g, ' ').trim();
if (!clean) return 'Add some study notes first, then press Generate again.';
const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
if (aiMode === 'quiz') {
return `Demo fallback (no proxy configured): turn your first note into a question — "What
does this describe: ${sentences[0].slice(0, 120)}${sentences[0].length > 120 ? '…' : ''}"`;
}
if (aiMode === 'study-plan') {
return `Demo fallback (no proxy configured):\n1) Read your notes once.\n2) Say the key ideas
aloud.\n3) Write one practice question.\n4) Revisit tomorrow.`;
}
return `Demo fallback (no proxy configured): ${sentences.slice(0, 3).join(' ')}`;
}
const aiOutput = $('#ai-output');
const aiStatus = $('#ai-status');
const generateBtn = $('#ai-generate');
generateBtn.addEventListener('click', async () => {
const notes = notesBox.value.trim();
const prompt = modePrompts[aiMode](notes, $('#ai-input').value.trim());
generateBtn.disabled = true;
aiStatus.textContent = '⏳ Generating via secure AI proxy…';
aiOutput.textContent = 'Please wait…';
try {
const res = await fetch(AI_PROXY_URL, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ mode: aiMode, prompt, notes }),
});
if (!res.ok) throw new Error(`Proxy returned ${res.status}`);
const data = await res.json();
aiOutput.textContent = data.reply || data.output || 'The proxy responded, but with no text.';
aiStatus.textContent = '✅ Generated via secure AI proxy';
} catch (err) {
// file:// or no server yet -> teach with a labelled fallback, don't crash
aiOutput.textContent = demoFallback(notes);
aiStatus.textContent = 'Demo fallback — proxy not reachable from this page';
console.warn('AI proxy unavailable, using demo fallback:', err.message);
} finally {
generateBtn.disabled = false;
}
});
/* ---------- Init ---------- */
loadNotes();
renderTasks();




