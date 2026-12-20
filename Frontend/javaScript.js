/* Class Desk – frontend for the Class Management System (Spring Boot API).
 *
 * Endpoints used (all from the existing controllers):
 *   /student  /teachers  /subject  /classes  /payments  /attendance  /enrollments
 * Notes:
 *   - Subjects and classes are updated with POST + id (Spring Data "save" updates an existing row),
 *     because PUT /subject/{id}/ has a trailing slash and PUT /classes/{id} only changes the name.
 *   - Teachers/students use their normal PUT endpoints.
 *   - Change API_BASE below (or set window.CMS_API_BASE before this script) if your backend is elsewhere.
 */
(() => {
  'use strict';

  const API_BASE = window.CMS_API_BASE ?? 'http://localhost:8080';

  /* ------------------------------------------------------------------ helpers */
  const $ = (sel, root = document) => root.querySelector(sel);
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];                       // Monday first
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const normDate = v => Array.isArray(v) ? `${v[0]}-${pad(v[1])}-${pad(v[2])}` : String(v ?? '').slice(0, 10);
  const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const dayIndex = s => {
    const k = String(s || '').trim().slice(0, 3).toLowerCase();
    return DAY_NAMES.findIndex(n => n.slice(0, 3).toLowerCase() === k);
  };
  const toMin = t => {
    if (t == null) return null;
    if (Array.isArray(t)) return t[0] * 60 + (t[1] || 0);
    const m = String(t).match(/^(\d{1,2}):(\d{2})/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  const minToHHMM = m => (m == null ? '' : `${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  const fmtTime = min => { const h = Math.floor(min / 60), m = min % 60; return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
  const monthLabel = key => { const [y, m] = key.split('-').map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${y}`; };
  const fmtDate = s => { const d = parseYmd(normDate(s)); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };
  const money = n => 'Rs. ' + Number(n || 0).toLocaleString('en-LK', { maximumFractionDigits: 2 });
  const plural = (n, w, many) => `${n} ${n === 1 ? w : (many || w + 's')}`;
  const byName = (a, b) => String(a).localeCompare(String(b));
  const sum = (list, f) => list.reduce((t, x) => t + Number(f(x) || 0), 0);
  const nowMinutes = d => d.getHours() * 60 + d.getMinutes();
  const monthKeyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const addMonths = (key, n) => { const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return monthKeyOf(d); };
  const initials = name => String(name || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();

  /* -------------------------------------------------------------------- state */
  const S = { students: [], teachers: [], subjects: [], classes: [], payments: [], attendance: [], enrollments: [], loaded: false, error: '' };
  let route = { view: 'dashboard', arg: '' };
  const filters = { students: '', teachers: '', subjects: '', classes: '' };
  const today0 = new Date();
  let cal = { y: today0.getFullYear(), m: today0.getMonth() };
  let payMonth = monthKeyOf(today0);
  const reminded = new Set();
  let lastSheetState = null;

  const studentById = id => S.students.find(s => s.student_id === id);
  const teacherById = id => S.teachers.find(t => t.teacher_id === id);
  const subjectById = id => S.subjects.find(s => s.subject_id === id);
  const classById = id => S.classes.find(c => c.class_id === id);
  const className = id => classById(id)?.class_name ?? `Class #${id}`;
  const subjectName = c => subjectById(c.subject_id)?.subject_name ?? '—';
  const teacherName = c => teacherById(c.teacher_id)?.teacher_name ?? '—';
  const enrolledIn = studentId => S.enrollments.filter(e => e.student_id === studentId);
  const studentsOfClass = classId => S.enrollments.filter(e => e.class_id === classId).map(e => studentById(e.student_id)).filter(Boolean).sort((a, b) => byName(a.student_name, b.student_name));

  /* ---------------------------------------------------------------- API layer */
  class ApiError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

  async function api(method, path, body) {
    let res;
    try {
      res = await fetch(API_BASE + path, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch { throw new ApiError('Cannot reach the backend.', 0); }
    if (!res.ok) throw new ApiError(`${method} ${path} failed (${res.status})`, res.status);
    const text = await res.text();
    try { return JSON.parse(text); } catch { return text; }
  }

  const friendly = (err, hint = '') => {
    if (err.status === 0 || err.status === 502) return `Can't reach the backend. Check that it is running at ${API_BASE}.`;
    if (err.status === 500) return hint || 'The database refused this. The name may already exist, or the record is still linked to other data.';
    if (err.status === 404) return 'The server could not find that record. Reload the page and try again.';
    return err.message;
  };

  async function loadAll() {
    const paths = ['/student', '/teachers', '/subject', '/classes', '/payments', '/attendance', '/enrollments'];
    const [students, teachers, subjects, classes, payments, attendance, enrollments] = await Promise.all(paths.map(p => api('GET', p)));
    Object.assign(S, { students, teachers, subjects, classes, payments, attendance, enrollments });
    normalise();
    S.loaded = true; S.error = '';
  }

  function normPayment(p) { p.payment_month = normDate(p.payment_month); p.payment_date = p.payment_date ? normDate(p.payment_date) : ''; return p; }
  function normAttendance(a) { a.attendance_date = normDate(a.attendance_date); return a; }
  function normClass(c) {
    c._day = dayIndex(c.day_of_week); c._start = toMin(c.start_time); c._end = toMin(c.end_time);
    c.fee = Number(c.monthly_fee || 0); return c;
  }
  function normalise() {
    S.students.sort((a, b) => a.student_id - b.student_id);
    S.teachers.sort((a, b) => a.teacher_id - b.teacher_id);
    S.subjects.sort((a, b) => a.subject_id - b.subject_id);
    S.payments.forEach(normPayment);
    S.attendance.forEach(normAttendance);
    S.enrollments.forEach(e => { e.enrollment_date = normDate(e.enrollment_date); });
    S.classes.forEach(normClass);
  }

  /* ------------------------------------------------------------ class timing */
  const windowText = c => c._start == null || c._end == null ? 'No time set' : `${fmtTime(c._start)} – ${fmtTime(c._end)}`;
  const dayTime = c => `${c.day_of_week || 'No day'} · ${windowText(c)}`;
  const sortClasses = list => [...list].sort((a, b) =>
    (WEEK_ORDER.indexOf(a._day) - WEEK_ORDER.indexOf(b._day)) || ((a._start ?? 0) - (b._start ?? 0)));
  /** State of a class RIGHT NOW: 'live' | 'upcoming' | 'ended' | 'none' (does not run today / no time set). */
  function stateNow(c, now = new Date()) {
    if (c._day !== now.getDay() || c._start == null || c._end == null) return 'none';
    const m = nowMinutes(now);
    if (m < c._start) return 'upcoming';
    if (m >= c._end) return 'ended';
    return 'live';
  }
  const classesOnDay = dow => sortClasses(S.classes.filter(c => c._day === dow));
  const todaysRecord = (classId, studentId, date) => S.attendance.find(a => a.class_id === classId && a.student_id === studentId && a.attendance_date === date);

  /* ------------------------------------------------------------------ chrome */
  let toastTimer;
  function toast(msg, error = false) {
    const el = $('#toast');
    el.textContent = msg; el.className = 'toast' + (error ? ' error' : ''); el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, error ? 5000 : 3000);
  }
  function tickClock() {
    const n = new Date();
    $('#clock').textContent = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
    $('#today-date').textContent = `${DAY_NAMES[n.getDay()]}, ${n.getDate()} ${MONTHS[n.getMonth()]}`;
  }
  const chip = (cls, text) => `<span class="chip ${cls}">${esc(text)}</span>`;
  const stateChip = st => st === 'none' ? '' : chip(st, { live: 'Live now', upcoming: 'Upcoming', ended: 'Ended' }[st]);
  const statusChip = s => {
    const k = String(s || '').toLowerCase();
    return chip(/^present/.test(k) ? 'present' : /^absent/.test(k) ? 'absent' : /^paid/.test(k) ? 'paid' : /^partial/.test(k) ? 'partial' : /^(unpaid|due)/.test(k) ? 'unpaid' : '', s || '—');
  };
  const rowBtns = (kind, id, extra = '') => `<div class="row-actions">${extra}
    <button class="btn small ghost" data-act="edit-${kind}" data-id="${id}">Edit</button>
    <button class="btn small danger" data-act="delete-${kind}" data-id="${id}">Delete</button></div>`;
  const toolbar = (kind, addLabel, placeholder, act) => `
    <div class="toolbar">
      <input type="search" id="filter" data-filter="${kind}" placeholder="${placeholder}" value="${esc(filters[kind])}" aria-label="${placeholder}">
      <button class="btn" data-act="${act}">${addLabel}</button>
    </div>`;
  const pageHead = (title, sub, actions = '') => `<div class="page-head"><div><h1>${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${actions}</div>`;

  /* ------------------------------------------------------------ dialog system */
  function openDialog(html, wide = false) {
    const box = $('#dialog .dlg');
    box.className = 'dlg' + (wide ? ' wide' : '');
    box.innerHTML = html;
    $('#dialog').hidden = false;
    box.querySelector('input:not([type=hidden]), select, .btn')?.focus();
  }
  const closeDialog = () => { $('#dialog').hidden = true; $('#dialog .dlg').innerHTML = ''; };

  function fieldHtml(f, v) {
    const val = v ?? f.value ?? '';
    const attrs = `id="f-${f.name}" name="${f.name}" ${f.required ? 'required' : ''} ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''} ${f.maxlength ? `maxlength="${f.maxlength}"` : ''} ${f.step ? `step="${f.step}"` : ''} ${f.inputmode ? `inputmode="${f.inputmode}"` : ''}`;
    const control = f.type === 'select'
      ? `<select ${attrs}>${f.options.map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(val) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`
      : `<input type="${f.type || 'text'}" ${attrs} value="${esc(val)}" ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''} autocomplete="off">`;
    return `<div class="field ${f.half ? 'half' : ''}"><label for="f-${f.name}">${esc(f.label)}</label>${control}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</div>`;
  }

  function formDialog({ title, intro, fields, values = {}, submitLabel = 'Save', onSubmit }) {
    openDialog(`
      <h2 id="dlg-title">${esc(title)}</h2>
      ${intro ? `<p class="muted">${esc(intro)}</p>` : ''}
      <form id="dlg-form" novalidate>
        <div class="fields">${fields.map(f => fieldHtml(f, values[f.name])).join('')}</div>
        <div class="form-error" id="dlg-error" role="alert" hidden></div>
        <div class="dlg-actions">
          <button type="button" class="btn ghost" data-act="close-dialog">Cancel</button>
          <button type="submit" class="btn" id="dlg-submit">${esc(submitLabel)}</button>
        </div>
      </form>`);
    const form = $('#dlg-form'), errBox = $('#dlg-error'), submit = $('#dlg-submit');
    const showErr = msg => { errBox.textContent = msg; errBox.hidden = !msg; };
    form.addEventListener('submit', async e => {
      e.preventDefault(); showErr('');
      const data = {};
      for (const f of fields) {
        const el = form.elements[f.name];
        let v = el.value.trim();
        if (f.required && v === '') { showErr(`${f.label} is required.`); el.focus(); return; }
        if (f.type === 'number' && v !== '') {
          v = Number(v);
          if (Number.isNaN(v) || (f.min != null && v < f.min) || (f.max != null && v > f.max)) {
            showErr(`${f.label} must be between ${f.min ?? '−∞'} and ${f.max ?? '∞'}.`); el.focus(); return;
          }
        }
        data[f.name] = v;
      }
      submit.disabled = true; submit.textContent = 'Saving…';
      try {
        const problem = await onSubmit(data);
        if (problem) { showErr(problem); submit.disabled = false; submit.textContent = submitLabel; return; }
        closeDialog();
      } catch (err) {
        showErr(friendly(err)); submit.disabled = false; submit.textContent = submitLabel;
      }
    });
  }

  function confirmDialog({ title, body, confirmLabel = 'Delete', onConfirm }) {
    openDialog(`
      <h2 id="dlg-title">${esc(title)}</h2>
      <div class="dlg-body">${body}</div>
      <div class="form-error" id="dlg-error" role="alert" hidden></div>
      <div class="dlg-actions">
        <button class="btn ghost" data-act="close-dialog">Cancel</button>
        <button class="btn danger-solid" id="dlg-confirm">${esc(confirmLabel)}</button>
      </div>`);
    $('#dlg-confirm').addEventListener('click', async e => {
      const b = e.currentTarget; b.disabled = true; b.textContent = 'Working…';
      try { await onConfirm(); closeDialog(); }
      catch (err) { const box = $('#dlg-error'); box.textContent = friendly(err); box.hidden = false; b.disabled = false; b.textContent = confirmLabel; }
    });
    $('#dlg-confirm').focus();
  }

  function infoDialog(title, body) {
    openDialog(`<h2 id="dlg-title">${esc(title)}</h2><div class="dlg-body">${body}</div>
      <div class="dlg-actions"><button class="btn" data-act="close-dialog">OK</button></div>`);
  }

  async function refresh(message) {
    try { await loadAll(); } catch (err) { toast(friendly(err), true); return; }
    renderRoute();
    if (message) toast(message);
  }

  /* ----------------------------------------------------------------- dashboard */
  function incomeByMonth() {
    const m = {};
    S.payments.forEach(p => { const k = p.payment_month.slice(0, 7); m[k] = (m[k] || 0) + Number(p.amount_paid || 0); });
    return m;
  }

  function calendarHtml() {
    const first = new Date(cal.y, cal.m, 1);
    const lead = (first.getDay() + 6) % 7;                       // Monday-first offset
    const days = new Date(cal.y, cal.m + 1, 0).getDate();
    const todayKey = ymd(new Date());
    let cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="cal-dow">${d}</div>`).join('');
    for (let i = 0; i < lead; i++) cells += '<div class="cal-day out" aria-hidden="true"></div>';
    for (let d = 1; d <= days; d++) {
      const date = new Date(cal.y, cal.m, d), key = ymd(date);
      const list = classesOnDay(date.getDay());
      const shown = list.slice(0, 3);
      cells += `<button class="cal-day ${key === todayKey ? 'today' : ''}" data-act="cal-day" data-date="${key}" aria-label="${d} ${MONTHS[cal.m]}, ${plural(list.length, 'class')}">
        <span class="cal-date">${d}</span>
        ${shown.map(c => `<span class="cal-ev" title="${esc(c.class_name)} ${esc(windowText(c))}">${c._start != null ? fmtTime(c._start).replace(' ', '').toLowerCase() : ''} ${esc(c.class_name)}</span>`).join('')}
        ${list.length > shown.length ? `<span class="cal-more">+${list.length - shown.length} more</span>` : ''}
      </button>`;
    }
    return `<div class="cal-head">
        <h2>${MONTHS[cal.m]} ${cal.y}</h2>
        <button class="btn small ghost" data-act="cal-prev" aria-label="Previous month">‹ Prev</button>
        <button class="btn small ghost" data-act="cal-today">Today</button>
        <button class="btn small ghost" data-act="cal-next" aria-label="Next month">Next ›</button>
      </div><div class="cal">${cells}</div>`;
  }

  function viewDashboard() {
    const now = new Date(), key = monthKeyOf(now), income = incomeByMonth();
    const keys = Array.from({ length: 12 }, (_, i) => addMonths(key, i - 11));
    const max = Math.max(1, ...keys.map(k => income[k] || 0));
    const year = String(now.getFullYear());
    const yearTotal = sum(Object.entries(income).filter(([k]) => k.startsWith(year)), ([, v]) => v);
    const bars = keys.map(k => `<div class="bar"><em>${income[k] ? Math.round(income[k]).toLocaleString('en-LK') : ''}</em>
      <div class="bar-fill ${k === key ? 'now' : ''}" style="height:${((income[k] || 0) / max) * 130}px" title="${monthLabel(k)}: ${money(income[k] || 0)}"></div><small>${monthLabel(k).slice(0, 3)}</small></div>`).join('');
    const rows = Object.keys(income).sort().reverse();

    return `${pageHead('Dashboard', `${DAY_NAMES[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`)}
      <div class="stats">
        <a class="stat" href="#students"><div class="stat-num">${S.students.length}</div><div class="stat-label">Total students</div></a>
        <a class="stat" href="#teachers"><div class="stat-num">${S.teachers.length}</div><div class="stat-label">Total teachers</div></a>
        <div class="stat accent"><div class="stat-num">${money(income[key] || 0)}</div><div class="stat-label">Income, ${monthLabel(key)}</div><div class="stat-sub">${year} so far: ${money(yearTotal)}</div></div>
        <a class="stat" href="#classes"><div class="stat-num">${S.classes.length}</div><div class="stat-label">Weekly classes</div></a>
      </div>
      <div class="panel">${calendarHtml()}</div>
      <div class="panel">
        <div class="panel-head"><h2>Monthly income</h2><span class="muted">Last 12 months, Rs.</span></div>
        <div class="bars" role="img" aria-label="Monthly income for the last 12 months">${bars}</div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Income by month</h2></div>
        ${rows.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Month</th><th class="num">Payments</th><th class="num">Income</th></tr></thead><tbody>
          ${rows.map(k => `<tr><td>${monthLabel(k)}</td><td class="num">${S.payments.filter(p => p.payment_month.startsWith(k)).length}</td><td class="num"><strong>${money(income[k])}</strong></td></tr>`).join('')}
        </tbody></table></div>` : '<p class="empty">No payments recorded yet.</p>'}
      </div>`;
  }

  function showCalendarDay(dateStr) {
    const d = parseYmd(dateStr), list = classesOnDay(d.getDay());
    infoDialog(`${DAY_NAMES[d.getDay()]}, ${fmtDate(dateStr)}`, list.length
      ? `<ul class="mini-list">${list.map(c => `<li><span><strong>${esc(c.class_name)}</strong><br><span class="muted">${esc(subjectName(c))} · ${esc(teacherName(c))}</span></span><span>${esc(windowText(c))}</span></li>`).join('')}</ul>`
      : '<p class="muted">No classes on this day.</p>');
  }

  /* ------------------------------------------------------------------ students */
  function studentsTable() {
    const q = filters.students.trim().toLowerCase();
    const list = S.students.filter(s => !q || s.student_name.toLowerCase().includes(q) || String(s.student_id) === q || `grade ${s.grade}` === q || String(s.phone_no || '').includes(q));
    if (!list.length) return `<p class="empty">${S.students.length ? 'No students match your search.' : 'No students yet. Add the first one.'}</p>`;
    return `<div class="table-wrap"><table class="data">
      <thead><tr><th class="num">ID</th><th>Name</th><th class="num">Grade</th><th class="num">Age</th><th>Phone</th><th></th></tr></thead>
      <tbody>${list.map(s => `<tr><td class="num">${s.student_id}</td><td><strong>${esc(s.student_name)}</strong></td><td class="num">${s.grade}</td><td class="num">${esc(s.age ?? '')}</td><td>${esc(s.phone_no || '')}</td>
        <td>${rowBtns('student', s.student_id, `<a class="btn small ghost" href="#search/${s.student_id}">Details</a>`)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  const viewStudents = () => `${pageHead('Students', `${plural(S.students.length, 'student')} registered.`)}
    ${toolbar('students', 'Add student', 'Search by name, ID, grade or phone', 'add-student')}<div class="panel" id="list-area">${studentsTable()}</div>`;

  const studentFields = [
    { name: 'student_name', label: 'Full name', required: true, maxlength: 100 },
    { name: 'grade', label: 'Grade', type: 'number', required: true, min: 1, max: 13, half: true, inputmode: 'numeric' },
    { name: 'age', label: 'Age', type: 'number', min: 3, max: 100, half: true, inputmode: 'numeric' },
    { name: 'phone_no', label: 'Phone', maxlength: 15, inputmode: 'tel', hint: 'Up to 15 characters.' },
  ];
  const studentPayload = v => ({ student_name: v.student_name, grade: v.grade, age: v.age === '' ? 0 : v.age, phone_no: v.phone_no || null });

  function addStudent() {
    formDialog({ title: 'Add student', fields: studentFields, submitLabel: 'Add student',
      onSubmit: async v => { await api('POST', '/student', studentPayload(v)); await refresh('Student added.'); } });
  }
  function editStudent(id) {
    const s = studentById(id);
    formDialog({ title: `Edit ${s.student_name}`, fields: studentFields, values: s, submitLabel: 'Save changes',
      onSubmit: async v => { await api('PUT', `/student/${id}`, studentPayload(v)); await refresh('Student updated.'); } });
  }
  function deleteStudent(id) {
    const s = studentById(id);
    const pays = S.payments.filter(p => p.student_id === id), att = S.attendance.filter(a => a.student_id === id), enr = enrolledIn(id);
    confirmDialog({
      title: `Delete ${s.student_name}?`,
      body: `<p>This removes student ID ${id}.</p>${pays.length || att.length || enr.length ? `<p class="warn">Their ${plural(enr.length, 'enrollment')}, ${plural(pays.length, 'payment record')} and ${plural(att.length, 'attendance record')} will be deleted too.</p>` : ''}<p>This can't be undone.</p>`,
      onConfirm: async () => {
        for (const a of att) await api('DELETE', `/attendance/${a.attendance_id}`);
        for (const p of pays) await api('DELETE', `/payments/${p.payment_id}`);
        for (const e of enr) await api('DELETE', `/enrollments/${e.enrollment_id}`);
        await api('DELETE', `/student/${id}`);
        await refresh('Student deleted.');
      },
    });
  }

  /* ------------------------------------------------------------------ teachers */
  function teachersTable() {
    const q = filters.teachers.trim().toLowerCase();
    const list = S.teachers.filter(t => !q || t.teacher_name.toLowerCase().includes(q) || String(t.teacher_id) === q);
    if (!list.length) return `<p class="empty">${S.teachers.length ? 'No teachers match your search.' : 'No teachers yet. Add the first one.'}</p>`;
    return `<div class="table-wrap"><table class="data">
      <thead><tr><th class="num">ID</th><th>Name</th><th>Phone</th><th>Classes</th><th></th></tr></thead>
      <tbody>${list.map(t => {
        const cs = S.classes.filter(c => c.teacher_id === t.teacher_id);
        return `<tr><td class="num">${t.teacher_id}</td><td><strong>${esc(t.teacher_name)}</strong></td><td>${esc(t.phone_on || '')}</td>
          <td>${cs.length ? cs.map(c => esc(c.class_name)).join('<br>') : '<span class="muted">None</span>'}</td><td>${rowBtns('teacher', t.teacher_id)}</td></tr>`;
      }).join('')}</tbody></table></div>`;
  }
  const viewTeachers = () => `${pageHead('Teachers', `${plural(S.teachers.length, 'teacher')}.`)}
    ${toolbar('teachers', 'Add teacher', 'Search by name or ID', 'add-teacher')}<div class="panel" id="list-area">${teachersTable()}</div>`;

  const teacherFields = [
    { name: 'teacher_name', label: 'Full name', required: true, maxlength: 100 },
    { name: 'phone_on', label: 'Phone', maxlength: 15, inputmode: 'tel', hint: 'Up to 15 characters.' },
  ];
  const teacherPayload = v => ({ teacher_name: v.teacher_name, phone_on: v.phone_on || null });
  function addTeacher() {
    formDialog({ title: 'Add teacher', fields: teacherFields, submitLabel: 'Add teacher',
      onSubmit: async v => { await api('POST', '/teachers', teacherPayload(v)); await refresh('Teacher added.'); } });
  }
  function editTeacher(id) {
    const t = teacherById(id);
    formDialog({ title: `Edit ${t.teacher_name}`, fields: teacherFields, values: t, submitLabel: 'Save changes',
      onSubmit: async v => { await api('PUT', `/teachers/${id}`, teacherPayload(v)); await refresh('Teacher updated.'); } });
  }
  function deleteTeacher(id) {
    const t = teacherById(id), cs = S.classes.filter(c => c.teacher_id === id);
    if (cs.length) {
      infoDialog(`Can't delete ${t.teacher_name}`, `<p>This teacher is assigned to ${plural(cs.length, 'class', 'classes')}:</p><ul>${cs.map(c => `<li>${esc(c.class_name)}</li>`).join('')}</ul><p>Give those classes to another teacher (or delete them) first.</p>`);
      return;
    }
    confirmDialog({ title: `Delete ${t.teacher_name}?`, body: '<p>This can\'t be undone.</p>',
      onConfirm: async () => { await api('DELETE', `/teachers/${id}`); await refresh('Teacher deleted.'); } });
  }

  /* ------------------------------------------------------------------ subjects */
  function subjectsTable() {
    const q = filters.subjects.trim().toLowerCase();
    const list = S.subjects.filter(s => !q || s.subject_name.toLowerCase().includes(q));
    if (!list.length) return `<p class="empty">${S.subjects.length ? 'No subjects match your search.' : 'No subjects yet. Add the first one.'}</p>`;
    return `<div class="table-wrap"><table class="data">
      <thead><tr><th class="num">ID</th><th>Subject</th><th class="num">Classes</th><th></th></tr></thead>
      <tbody>${list.map(s => `<tr><td class="num">${s.subject_id}</td><td><strong>${esc(s.subject_name)}</strong></td>
        <td class="num">${S.classes.filter(c => c.subject_id === s.subject_id).length}</td><td>${rowBtns('subject', s.subject_id)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  const viewSubjects = () => `${pageHead('Subjects', `${plural(S.subjects.length, 'subject')}.`)}
    ${toolbar('subjects', 'Add subject', 'Search subjects', 'add-subject')}<div class="panel" id="list-area">${subjectsTable()}</div>`;

  const subjectFields = [{ name: 'subject_name', label: 'Subject name', required: true, maxlength: 100 }];
  function addSubject() {
    formDialog({ title: 'Add subject', fields: subjectFields, submitLabel: 'Add subject',
      onSubmit: async v => { await api('POST', '/subject', { subject_name: v.subject_name }); await refresh('Subject added.'); } });
  }
  function editSubject(id) {
    const s = subjectById(id);
    formDialog({ title: `Edit ${s.subject_name}`, fields: subjectFields, values: s, submitLabel: 'Save changes',
      onSubmit: async v => { await api('POST', '/subject', { subject_id: id, subject_name: v.subject_name }); await refresh('Subject updated.'); } });
  }
  function deleteSubject(id) {
    const s = subjectById(id), cs = S.classes.filter(c => c.subject_id === id);
    if (cs.length) {
      infoDialog(`Can't delete ${s.subject_name}`, `<p>${plural(cs.length, 'class', 'classes')} use this subject:</p><ul>${cs.map(c => `<li>${esc(c.class_name)}</li>`).join('')}</ul><p>Delete or change those classes first.</p>`);
      return;
    }
    confirmDialog({ title: `Delete ${s.subject_name}?`, body: '<p>This can\'t be undone.</p>',
      onConfirm: async () => { await api('DELETE', `/subject/${id}`); await refresh('Subject deleted.'); } });
  }

  /* ------------------------------------------------------------------- classes */
  function classesTable() {
    const q = filters.classes.trim().toLowerCase();
    const list = sortClasses(S.classes).filter(c => !q || c.class_name.toLowerCase().includes(q) || subjectName(c).toLowerCase().includes(q) || teacherName(c).toLowerCase().includes(q) || `grade ${c.grade}` === q);
    if (!list.length) return `<p class="empty">${S.classes.length ? 'No classes match your search.' : 'No classes yet. Add the first one.'}</p>`;
    return `<div class="table-wrap"><table class="data">
      <thead><tr><th class="num">ID</th><th>Class</th><th>Subject</th><th>Teacher</th><th class="num">Grade</th><th>Day &amp; time</th><th class="num">Monthly fee</th><th class="num">Students</th><th></th></tr></thead>
      <tbody>${list.map(c => `<tr><td class="num">${c.class_id}</td><td><strong>${esc(c.class_name)}</strong></td><td>${esc(subjectName(c))}</td><td>${esc(teacherName(c))}</td>
        <td class="num">${c.grade}</td><td>${esc(dayTime(c))}</td><td class="num">${money(c.fee)}</td><td class="num">${S.enrollments.filter(e => e.class_id === c.class_id).length}</td>
        <td>${rowBtns('class', c.class_id, `<button class="btn small ghost" data-act="class-students" data-id="${c.class_id}">Students</button>`)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  const viewClasses = () => `${pageHead('Class management', `${plural(S.classes.length, 'class', 'classes')}. Pick the subject, teacher and grade for each.`)}
    ${toolbar('classes', 'Add class', 'Search by class, subject, teacher or "grade 10"', 'add-class')}<div class="panel" id="list-area">${classesTable()}</div>`;

  const dayOptions = WEEK_ORDER.map(i => ({ value: DAY_NAMES[i], label: DAY_NAMES[i] }));
  const timeFields = [
    { name: 'day_of_week', label: 'Day of the week', type: 'select', options: dayOptions, required: true },
    { name: 'start_time', label: 'Starts', type: 'time', required: true, half: true },
    { name: 'end_time', label: 'Ends', type: 'time', required: true, half: true },
  ];
  const classBody = (c, patch) => ({
    class_id: c.class_id, subject_id: c.subject_id, teacher_id: c.teacher_id, grade: c.grade, class_name: c.class_name,
    day_of_week: c.day_of_week, start_time: minToHHMM(c._start) || null, end_time: minToHHMM(c._end) || null, monthly_fee: c.fee, ...patch,
  });
  /** Teacher can't be in two places: returns a message if the new slot clashes with another class of the same teacher. */
  function clashMessage(teacherId, day, start, end, ignoreId) {
    const other = S.classes.find(c => c.class_id !== ignoreId && c.teacher_id === teacherId && c._day === dayIndex(day) && c._start != null && c._end != null && start < c._end && end > c._start);
    return other ? `${teacherById(teacherId)?.teacher_name ?? 'This teacher'} already teaches "${other.class_name}" on ${other.day_of_week}, ${windowText(other)}.` : '';
  }
  const timeProblem = v => (toMin(v.end_time) <= toMin(v.start_time) ? 'The end time must be after the start time.' : '');

  function classFormFields() {
    return [
      { name: 'subject_id', label: 'Subject', type: 'select', required: true, half: true, options: S.subjects.map(s => ({ value: s.subject_id, label: s.subject_name })) },
      { name: 'teacher_id', label: 'Teacher', type: 'select', required: true, half: true, options: S.teachers.map(t => ({ value: t.teacher_id, label: t.teacher_name })) },
      { name: 'grade', label: 'Grade', type: 'number', required: true, min: 1, max: 13, half: true, inputmode: 'numeric' },
      { name: 'class_name', label: 'Class name', maxlength: 100, half: true, hint: 'Leave empty to use "Subject - Grade N".' },
      ...timeFields,
      { name: 'monthly_fee', label: 'Monthly fee (Rs.)', type: 'number', required: true, min: 0, step: '0.01', inputmode: 'decimal' },
    ];
  }
  function classPayloadFrom(v, id) {
    const subject = subjectById(Number(v.subject_id));
    const body = { subject_id: Number(v.subject_id), teacher_id: Number(v.teacher_id), grade: v.grade,
      class_name: v.class_name || `${subject.subject_name} - Grade ${v.grade}`, day_of_week: v.day_of_week,
      start_time: v.start_time, end_time: v.end_time, monthly_fee: v.monthly_fee };
    if (id) body.class_id = id;
    return body;
  }
  function needSubjectsTeachers() {
    if (S.subjects.length && S.teachers.length) return false;
    infoDialog('Add a subject and a teacher first', `<p>A class needs a subject and a teacher. ${!S.subjects.length ? '<a href="#subjects" data-act="close-dialog">Add a subject</a>. ' : ''}${!S.teachers.length ? '<a href="#teachers" data-act="close-dialog">Add a teacher</a>.' : ''}</p>`);
    return true;
  }
  function addClass() {
    if (needSubjectsTeachers()) return;
    formDialog({ title: 'Add class', fields: classFormFields(), values: { day_of_week: 'Monday', monthly_fee: 0 }, submitLabel: 'Add class',
      onSubmit: async v => {
        const p = timeProblem(v) || clashMessage(Number(v.teacher_id), v.day_of_week, toMin(v.start_time), toMin(v.end_time), 0);
        if (p) return p;
        await api('POST', '/classes', classPayloadFrom(v));
        await refresh('Class added.');
      } });
  }
  function editClass(id) {
    const c = classById(id);
    formDialog({ title: `Edit ${c.class_name}`, fields: classFormFields(),
      values: { ...c, start_time: minToHHMM(c._start), end_time: minToHHMM(c._end), monthly_fee: c.fee }, submitLabel: 'Save changes',
      onSubmit: async v => {
        const p = timeProblem(v) || clashMessage(Number(v.teacher_id), v.day_of_week, toMin(v.start_time), toMin(v.end_time), id);
        if (p) return p;
        await api('POST', '/classes', classPayloadFrom(v, id));
        await refresh('Class updated.');
      } });
  }
  function deleteClass(id) {
    const c = classById(id);
    const pays = S.payments.filter(p => p.class_id === id), att = S.attendance.filter(a => a.class_id === id), enr = S.enrollments.filter(e => e.class_id === id);
    confirmDialog({
      title: `Delete ${c.class_name}?`,
      body: `<p>This removes the class.</p>${pays.length || att.length || enr.length ? `<p class="warn">Its ${plural(enr.length, 'enrollment')}, ${plural(pays.length, 'payment record')} and ${plural(att.length, 'attendance record')} will be deleted too.</p>` : ''}<p>This can't be undone.</p>`,
      onConfirm: async () => {
        for (const a of att) await api('DELETE', `/attendance/${a.attendance_id}`);
        for (const p of pays) await api('DELETE', `/payments/${p.payment_id}`);
        for (const e of enr) await api('DELETE', `/enrollments/${e.enrollment_id}`);
        await api('DELETE', `/classes/${id}`);
        await refresh('Class deleted.');
      },
    });
  }

  /* Students of one class: list, remove, add by ID */
  function classStudentsDialog(classId, msg = '') {
    const c = classById(classId), list = studentsOfClass(classId);
    openDialog(`<h2 id="dlg-title">${esc(c.class_name)}</h2><p class="muted">${plural(list.length, 'student')} enrolled</p>
      ${list.length ? `<ul class="mini-list">${list.map(s => `<li><span>${esc(s.student_name)} <span class="muted">· ID ${s.student_id} · Grade ${s.grade}</span></span>
        <button class="btn small danger" data-act="unenroll" data-student="${s.student_id}" data-class="${classId}">Remove</button></li>`).join('')}</ul>` : '<p class="empty">No students yet.</p>'}
      <form class="inline-form" id="enroll-by-id" data-class="${classId}"><input type="number" min="1" id="enroll-id" placeholder="Student ID to add" required><button class="btn" type="submit">Add student</button></form>
      <div class="form-error" id="dlg-error" role="alert" ${msg ? '' : 'hidden'}>${esc(msg)}</div>
      <div class="dlg-actions"><button class="btn ghost" data-act="close-dialog">Close</button></div>`, true);
  }
  async function enroll(studentId, classId) {
    if (S.enrollments.some(e => e.student_id === studentId && e.class_id === classId)) return 'That student is already in this class.';
    const saved = await api('POST', '/enrollments', { student_id: studentId, class_id: classId });
    saved.enrollment_date = normDate(saved.enrollment_date);
    S.enrollments.push(saved);
    return '';
  }
  async function unenroll(studentId, classId) {
    const e = S.enrollments.find(x => x.student_id === studentId && x.class_id === classId);
    if (!e) return;
    await api('DELETE', `/enrollments/${e.enrollment_id}`);
    S.enrollments = S.enrollments.filter(x => x !== e);
  }

  /* --------------------------------------------------------------------- fees */
  function viewFees() {
    const list = sortClasses(S.classes);
    return `${pageHead('Class fees', 'Each class has its own monthly fee. Change it whenever you need to.')}
      <div class="panel">${list.length ? `<div class="table-wrap"><table class="data">
        <thead><tr><th>Class</th><th>Subject</th><th>Teacher</th><th class="num">Grade</th><th class="num">Students</th><th class="num">Monthly fee</th><th></th></tr></thead>
        <tbody>${list.map(c => `<tr><td><strong>${esc(c.class_name)}</strong></td><td>${esc(subjectName(c))}</td><td>${esc(teacherName(c))}</td><td class="num">${c.grade}</td>
          <td class="num">${S.enrollments.filter(e => e.class_id === c.class_id).length}</td><td class="num"><strong>${money(c.fee)}</strong></td>
          <td><div class="row-actions"><button class="btn small" data-act="edit-fee" data-id="${c.class_id}">Set fee</button></div></td></tr>`).join('')}</tbody></table></div>`
        : '<p class="empty">No classes yet. Add classes first.</p>'}</div>`;
  }
  function editFee(id) {
    const c = classById(id);
    formDialog({ title: `Fee for ${c.class_name}`, intro: `Current monthly fee: ${money(c.fee)}. A new fee applies to future dues; recorded payments stay as they are.`,
      fields: [{ name: 'monthly_fee', label: 'Monthly fee (Rs.)', type: 'number', required: true, min: 0, step: '0.01', inputmode: 'decimal' }],
      values: { monthly_fee: c.fee }, submitLabel: 'Save fee',
      onSubmit: async v => { await api('POST', '/classes', classBody(c, { monthly_fee: v.monthly_fee })); await refresh('Fee updated.'); } });
  }

  /* ----------------------------------------------------------------- timetable */
  function viewTimetable() {
    const todayDow = new Date().getDay();
    const cols = WEEK_ORDER.map(dow => `<div class="week-col ${dow === todayDow ? 'today' : ''}"><h3>${DAY_NAMES[dow]}</h3>
      ${classesOnDay(dow).map(c => `<div class="slot"><b>${esc(c.class_name)}</b><span>${esc(windowText(c))}</span></div>`).join('') || '<span class="muted">—</span>'}</div>`).join('');
    const list = sortClasses(S.classes);
    return `${pageHead('Class time table', 'Set the day, start time and end time of every class. These times also appear on the dashboard calendar.')}
      <div class="panel"><div class="panel-head"><h2>Week at a glance</h2></div><div class="week">${cols}</div></div>
      <div class="panel"><div class="panel-head"><h2>All classes</h2></div>${list.length ? `<div class="table-wrap"><table class="data">
        <thead><tr><th>Class</th><th>Teacher</th><th>Day</th><th>Starts</th><th>Ends</th><th></th></tr></thead>
        <tbody>${list.map(c => `<tr><td><strong>${esc(c.class_name)}</strong></td><td>${esc(teacherName(c))}</td><td>${esc(c.day_of_week || '—')}</td>
          <td>${c._start != null ? fmtTime(c._start) : '—'}</td><td>${c._end != null ? fmtTime(c._end) : '—'}</td>
          <td><div class="row-actions"><button class="btn small" data-act="edit-time" data-id="${c.class_id}">Change time</button></div></td></tr>`).join('')}</tbody></table></div>`
        : '<p class="empty">No classes yet. Add classes first.</p>'}</div>`;
  }
  function editTime(id) {
    const c = classById(id);
    formDialog({ title: `Time for ${c.class_name}`, fields: timeFields,
      values: { day_of_week: c.day_of_week || 'Monday', start_time: minToHHMM(c._start), end_time: minToHHMM(c._end) }, submitLabel: 'Save time',
      onSubmit: async v => {
        const p = timeProblem(v) || clashMessage(c.teacher_id, v.day_of_week, toMin(v.start_time), toMin(v.end_time), id);
        if (p) return p;
        await api('POST', '/classes', classBody(c, { day_of_week: v.day_of_week, start_time: v.start_time, end_time: v.end_time }));
        await refresh('Class time updated.');
      } });
  }

  /* ------------------------------------------------------------- student search */
  const idForm = (formId, value, label) => `<form class="toolbar" id="${formId}" autocomplete="off">
    <input type="number" min="1" name="sid" value="${esc(value)}" placeholder="Enter Student ID" aria-label="Student ID" required><button class="btn" type="submit">${label}</button></form>`;

  function attendanceSummary(att) {
    const present = att.filter(a => /^present/i.test(a.status)).length;
    return { total: att.length, present, absent: att.length - present, pct: att.length ? Math.round(present / att.length * 100) : null };
  }

  function viewSearch(arg) {
    const head = pageHead('Student ID search', 'Type a student ID to see everything about that student.');
    if (!arg) return `${head}${idForm('search-form', '', 'Search')}<div class="panel"><p class="empty">Enter a student ID above.</p></div>`;
    const id = Number(arg), s = studentById(id);
    if (!s) return `${head}${idForm('search-form', arg, 'Search')}<div class="panel"><p class="empty">No student found with ID ${esc(arg)}.</p></div>`;

    const enr = enrolledIn(id), pays = S.payments.filter(p => p.student_id === id).sort((a, b) => b.payment_month.localeCompare(a.payment_month) || b.payment_id - a.payment_id);
    const att = S.attendance.filter(a => a.student_id === id).sort((a, b) => b.attendance_date.localeCompare(a.attendance_date));
    const sm = attendanceSummary(att);
    return `${head}${idForm('search-form', arg, 'Search')}
      <div class="panel"><div class="profile"><div class="avatar" aria-hidden="true">${esc(initials(s.student_name))}</div>
        <div style="flex:1"><h2>${esc(s.student_name)}</h2>
          <div class="kv"><span>ID <b>${s.student_id}</b></span><span>Grade <b>${s.grade}</b></span><span>Age <b>${esc(s.age ?? '—')}</b></span><span>Phone <b>${esc(s.phone_no || '—')}</b></span></div></div>
        <div class="row-actions"><button class="btn small ghost" data-act="edit-student" data-id="${id}">Edit</button><a class="btn small" href="#payments/${id}">Payments</a></div></div></div>

      <div class="panel"><div class="panel-head"><h2>Classes attended</h2><button class="btn small" data-act="enroll-student" data-id="${id}">Enroll in a class</button></div>
        ${enr.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Class</th><th>Subject</th><th>Teacher</th><th>Day &amp; time</th><th class="num">Monthly fee</th><th>Since</th><th></th></tr></thead>
          <tbody>${enr.map(e => { const c = classById(e.class_id); return c ? `<tr><td><strong>${esc(c.class_name)}</strong></td><td>${esc(subjectName(c))}</td><td>${esc(teacherName(c))}</td><td>${esc(dayTime(c))}</td><td class="num">${money(c.fee)}</td><td>${esc(fmtDate(e.enrollment_date))}</td>
            <td><div class="row-actions"><button class="btn small danger" data-act="unenroll" data-student="${id}" data-class="${c.class_id}" data-stay="1">Remove</button></div></td></tr>` : ''; }).join('')}</tbody></table></div>`
          : '<p class="empty">Not enrolled in any class yet.</p>'}</div>

      <div class="panel"><div class="panel-head"><h2>Payment details</h2><a class="btn small ghost" href="#payments/${id}">Open payments</a></div>
        ${pays.length ? `<div class="pill-row"><div class="pill"><b>${money(sum(pays, p => p.amount_paid))}</b><span>Total paid</span></div><div class="pill"><b>${pays.length}</b><span>Payment records</span></div></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>Month</th><th>Class</th><th class="num">Paid</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>${pays.map(p => `<tr><td>${monthLabel(p.payment_month)}</td><td>${esc(className(p.class_id))}</td><td class="num">${money(p.amount_paid)}</td><td>${p.payment_date ? esc(fmtDate(p.payment_date)) : '—'}</td><td>${statusChip(p.status)}</td></tr>`).join('')}</tbody></table></div>`
          : '<p class="empty">No payments recorded.</p>'}</div>

      <div class="panel"><div class="panel-head"><h2>Attendance details</h2></div>
        ${att.length ? `<div class="pill-row"><div class="pill"><b>${sm.pct}%</b><span>Attendance rate</span></div><div class="pill"><b>${sm.present}</b><span>Present</span></div><div class="pill"><b>${sm.absent}</b><span>Absent</span></div></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th>Class</th><th>Status</th></tr></thead>
          <tbody>${att.map(a => `<tr><td>${esc(fmtDate(a.attendance_date))}</td><td>${esc(className(a.class_id))}</td><td>${statusChip(a.status)}</td></tr>`).join('')}</tbody></table></div>`
          : '<p class="empty">No attendance recorded yet.</p>'}</div>`;
  }
  function enrollStudentDialog(id) {
    const s = studentById(id), have = new Set(enrolledIn(id).map(e => e.class_id));
    const options = sortClasses(S.classes.filter(c => !have.has(c.class_id))).sort((a, b) => (b.grade === s.grade) - (a.grade === s.grade));
    if (!options.length) { infoDialog('Nothing to enroll in', '<p>This student is already in every class (or no classes exist yet).</p>'); return; }
    formDialog({ title: `Enroll ${s.student_name}`, submitLabel: 'Enroll',
      fields: [{ name: 'class_id', label: 'Class', type: 'select', required: true, options: options.map(c => ({ value: c.class_id, label: `${c.class_name} · ${dayTime(c)} · ${money(c.fee)}${c.grade === s.grade ? '' : ` · Grade ${c.grade}`}` })) }],
      onSubmit: async v => { const p = await enroll(id, Number(v.class_id)); if (p) return p; renderRoute(); toast('Student enrolled.'); } });
  }

  /* ---------------------------------------------------------------- attendance */
  function viewAttendance(arg) {
    return arg ? viewSheet(Number(arg)) : viewAttendanceHome();
  }
  function viewAttendanceHome() {
    const now = new Date(), todays = classesOnDay(now.getDay()), today = ymd(now);
    const rows = todays.map(c => {
      const st = stateNow(c, now), n = studentsOfClass(c.class_id).length, marked = S.attendance.filter(a => a.class_id === c.class_id && a.attendance_date === today).length;
      return `<tr><td><strong>${esc(c.class_name)}</strong><br><span class="muted">${esc(teacherName(c))}</span></td><td>${esc(windowText(c))}</td><td>${stateChip(st)}</td><td class="num">${marked} / ${n}</td>
        <td><div class="row-actions"><a class="btn small ${st === 'live' ? 'live' : 'ghost'}" href="#attendance/${c.class_id}">${st === 'live' ? 'Take attendance' : 'View'}</a></div></td></tr>`;
    }).join('');
    return `${pageHead('Attendance', `${DAY_NAMES[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}. Attendance can only be taken while the class is running.`)}
      <div class="panel"><div class="panel-head"><h2>Today's classes</h2><span class="muted">${todays.length ? plural(todays.length, 'class', 'classes') : 'No classes today'}</span></div>
        ${todays.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Class</th><th>Time</th><th>Status</th><th class="num">Marked</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="empty">Nothing is scheduled for today.</p>'}</div>`;
  }
  function viewSheet(classId) {
    const c = classById(classId);
    if (!c) return `${pageHead('Attendance', '')}<div class="panel"><p class="empty">Class not found. <a href="#attendance">Back to attendance</a></p></div>`;
    const now = new Date(), today = ymd(now), st = stateNow(c, now), list = studentsOfClass(classId);
    lastSheetState = st;
    const banner = {
      live: `<div class="banner live">Class is running now (${esc(windowText(c))}). Mark each student below. Each choice is saved straight away.</div>`,
      upcoming: `<div class="banner upcoming">This class starts at ${c._start != null ? fmtTime(c._start) : '—'} today. Attendance opens when it starts.</div>`,
      ended: `<div class="banner ended">This class has finished, so attendance is locked. You can still see what was recorded.</div>`,
      none: `<div class="banner ended">${c._start == null ? 'This class has no time set.' : `This class runs on ${esc(c.day_of_week)}s, not today.`} Attendance can only be taken during class time.</div>`,
    }[st];
    const canMark = st === 'live';
    const rows = list.map(s => {
      const rec = todaysRecord(classId, s.student_id, today), cur = rec ? String(rec.status).toLowerCase() : '';
      return `<tr><td class="num">${s.student_id}</td><td><strong>${esc(s.student_name)}</strong></td><td>${rec ? statusChip(rec.status) : '<span class="muted">Not marked</span>'}</td>
        <td><div class="mark"><button class="btn small ghost ${cur === 'present' ? 'on-present' : ''}" data-act="mark" data-class="${classId}" data-student="${s.student_id}" data-status="Present" ${canMark ? '' : 'disabled'}>Present</button>
        <button class="btn small ghost ${cur === 'absent' ? 'on-absent' : ''}" data-act="mark" data-class="${classId}" data-student="${s.student_id}" data-status="Absent" ${canMark ? '' : 'disabled'}>Absent</button></div></td></tr>`;
    }).join('');
    return `${pageHead(c.class_name, `${esc(subjectName(c))} · ${esc(teacherName(c))} · ${esc(dayTime(c))} ${stateChip(st)}`, '<a class="btn ghost" href="#attendance">← All classes</a>')}
      ${banner}
      <div class="panel"><div class="panel-head"><h2>${plural(list.length, 'student')}</h2>${canMark && list.length ? `<button class="btn small" data-act="mark-all" data-class="${classId}">Mark unmarked as present</button>` : ''}</div>
        ${list.length ? `<div class="table-wrap"><table class="data"><thead><tr><th class="num">ID</th><th>Name</th><th>Today</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
          : '<p class="empty">No students are enrolled in this class. Add them from the Class management page (Students button) or the Student ID search page.</p>'}</div>`;
  }
  async function markAttendance(classId, studentId, status) {
    const c = classById(classId), now = new Date();
    if (!c || stateNow(c, now) !== 'live') { toast('Attendance can only be taken while the class is running.', true); renderRoute(); return; }
    const date = ymd(now), ex = todaysRecord(classId, studentId, date);
    const body = { student_id: studentId, class_id: classId, attendance_date: date, status };
    try {
      const saved = normAttendance(ex ? await api('PUT', `/attendance/${ex.attendance_id}`, body) : await api('POST', '/attendance', body));
      if (ex) Object.assign(ex, saved); else S.attendance.push(saved);
      renderRoute();
    } catch (err) { toast(friendly(err), true); }
  }

  /* ------------------------------------------------------------ class reminder */
  function checkReminders() {
    if (!S.loaded || !$('#reminder').hidden || !$('#dialog').hidden) return;
    const now = new Date(), today = ymd(now);
    for (const c of S.classes) {
      if (stateNow(c, now) !== 'live') continue;
      const key = `${today}:${c.class_id}`;
      if (reminded.has(key)) continue;
      const list = studentsOfClass(c.class_id);
      if (!list.length) { reminded.add(key); continue; }
      if (list.every(s => todaysRecord(c.class_id, s.student_id, today))) { reminded.add(key); continue; }
      reminded.add(key);
      const box = $('#reminder .reminder');
      box.innerHTML = `<div class="bell" aria-hidden="true">🔔</div>
        <h2 id="rem-title">Time to take attendance</h2>
        <p class="dlg-body"><strong>${esc(c.class_name)}</strong> started at ${fmtTime(c._start)} and runs until ${fmtTime(c._end)}.</p>
        <div class="dlg-actions"><button class="btn ghost" data-act="close-reminder">Later</button><a class="btn live" href="#attendance/${c.class_id}" data-act="close-reminder">Take attendance</a></div>`;
      $('#reminder').hidden = false;
      box.querySelector('a').focus();
      return;
    }
  }
  const closeReminder = () => { $('#reminder').hidden = true; };

  /* ------------------------------------------------------------------ payments */
  function dueRows(studentId, month) {
    return enrolledIn(studentId).map(e => classById(e.class_id)).filter(Boolean).filter(c => e_ok(studentId, c, month)).map(c => {
      const recs = S.payments.filter(p => p.student_id === studentId && p.class_id === c.class_id && p.payment_month.startsWith(month));
      const paid = sum(recs, p => p.amount_paid), due = Math.max(0, c.fee - paid);
      return { c, paid, due, status: c.fee > 0 && due === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid' };
    });
  }
  /** A class counts for a month only if the student had joined by the end of that month. */
  function e_ok(studentId, c, month) {
    const e = S.enrollments.find(x => x.student_id === studentId && x.class_id === c.class_id);
    return !!e && e.enrollment_date.slice(0, 7) <= month;
  }

  function viewPayments(arg) {
    const head = pageHead('Payments', 'Search a student, see what is paid and what is still due, and record new payments.');
    if (!arg) return `${head}${idForm('pay-search-form', '', 'Find student')}<div class="panel"><p class="empty">Enter a student ID above.</p></div>`;
    const id = Number(arg), s = studentById(id);
    if (!s) return `${head}${idForm('pay-search-form', arg, 'Find student')}<div class="panel"><p class="empty">No student found with ID ${esc(arg)}.</p></div>`;

    const rows = dueRows(id, payMonth), totalFee = sum(rows, r => r.c.fee), totalPaid = sum(rows, r => r.paid), totalDue = sum(rows, r => r.due);
    const enr = enrolledIn(id);
    const first = enr.length ? enr.map(e => e.enrollment_date.slice(0, 7)).sort()[0] : null;
    const nowKey = monthKeyOf(new Date());
    const months = [];
    if (first) for (let k = first; k <= nowKey; k = addMonths(k, 1)) months.push(k);
    const monthRows = months.reverse().map(k => { const r = dueRows(id, k); return { k, fee: sum(r, x => x.c.fee), paid: sum(r, x => x.paid), due: sum(r, x => x.due) }; });
    const pays = S.payments.filter(p => p.student_id === id).sort((a, b) => b.payment_month.localeCompare(a.payment_month) || b.payment_id - a.payment_id);

    return `${head}${idForm('pay-search-form', arg, 'Find student')}
      <div class="panel"><div class="profile"><div class="avatar" aria-hidden="true">${esc(initials(s.student_name))}</div>
        <div style="flex:1"><h2>${esc(s.student_name)}</h2><div class="kv"><span>ID <b>${s.student_id}</b></span><span>Grade <b>${s.grade}</b></span><span>Phone <b>${esc(s.phone_no || '—')}</b></span></div></div>
        <a class="btn small ghost" href="#search/${id}">Full details</a></div></div>

      <div class="panel"><div class="panel-head"><h2>Fees for ${monthLabel(payMonth)}</h2>
          <div class="toolbar" style="margin:0"><input type="month" id="pay-month" value="${payMonth}" aria-label="Month"><button class="btn" data-act="add-payment" data-id="${id}" ${rows.length ? '' : 'disabled'}>Add payment</button></div></div>
        ${rows.length ? `<div class="pill-row"><div class="pill"><b>${money(totalFee)}</b><span>Monthly fees</span></div><div class="pill"><b>${money(totalPaid)}</b><span>Paid</span></div><div class="pill"><b>${money(totalDue)}</b><span>Still to pay</span></div></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>Class</th><th class="num">Fee</th><th class="num">Paid</th><th class="num">Due</th><th>Status</th><th></th></tr></thead>
          <tbody>${rows.map(r => `<tr><td><strong>${esc(r.c.class_name)}</strong><br><span class="muted">${esc(dayTime(r.c))}</span></td><td class="num">${money(r.c.fee)}</td><td class="num">${money(r.paid)}</td><td class="num">${money(r.due)}</td><td>${statusChip(r.status)}</td>
            <td><div class="row-actions"><button class="btn small" data-act="add-payment" data-id="${id}" data-class="${r.c.class_id}" ${r.due > 0 ? '' : 'disabled'}>Pay</button></div></td></tr>`).join('')}</tbody>
          <tfoot><tr><td>Total</td><td class="num">${money(totalFee)}</td><td class="num">${money(totalPaid)}</td><td class="num">${money(totalDue)}</td><td></td><td></td></tr></tfoot></table></div>`
          : `<p class="empty">${enr.length ? 'This student had not joined any class by that month.' : 'This student is not in any class yet. Enroll them from the student details page first.'}</p>`}</div>

      <div class="panel"><div class="panel-head"><h2>Month by month</h2></div>
        ${monthRows.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Month</th><th class="num">Fees</th><th class="num">Paid</th><th class="num">Still to pay</th></tr></thead>
          <tbody>${monthRows.map(m => `<tr><td><a href="#payments/${id}" data-act="pick-month" data-month="${m.k}">${monthLabel(m.k)}</a></td><td class="num">${money(m.fee)}</td><td class="num">${money(m.paid)}</td><td class="num ${m.due > 0 ? 'warn' : ''}">${money(m.due)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No months to show yet.</p>'}</div>

      <div class="panel"><div class="panel-head"><h2>Payment history</h2></div>
        ${pays.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Month</th><th>Class</th><th class="num">Amount</th><th>Paid on</th><th>Status</th><th></th></tr></thead>
          <tbody>${pays.map(p => `<tr><td>${monthLabel(p.payment_month)}</td><td>${esc(className(p.class_id))}</td><td class="num">${money(p.amount_paid)}</td><td>${p.payment_date ? esc(fmtDate(p.payment_date)) : '—'}</td><td>${statusChip(p.status)}</td>
            <td><div class="row-actions"><button class="btn small danger" data-act="delete-payment" data-id="${p.payment_id}">Delete</button></div></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No payments recorded yet.</p>'}</div>`;
  }

  function addPayment(studentId, classId) {
    const rows = dueRows(studentId, payMonth);
    if (!rows.length) { infoDialog('No classes for this month', '<p>Enroll the student in a class first.</p>'); return; }
    const pre = rows.find(r => r.c.class_id === classId) || rows.find(r => r.due > 0) || rows[0];
    formDialog({ title: 'Add payment', intro: `For ${studentById(studentId).student_name}, ${monthLabel(payMonth)}.`, submitLabel: 'Save payment',
      fields: [
        { name: 'class_id', label: 'Class', type: 'select', required: true, options: rows.map(r => ({ value: r.c.class_id, label: `${r.c.class_name} · fee ${money(r.c.fee)} · due ${money(r.due)}` })) },
        { name: 'payment_month', label: 'Month', type: 'month', required: true, half: true },
        { name: 'payment_date', label: 'Paid on', type: 'date', required: true, half: true },
        { name: 'amount', label: 'Amount (Rs.)', type: 'number', required: true, min: 0.01, step: '0.01', inputmode: 'decimal', hint: 'Defaults to the amount still due for the first class.' },
      ],
      values: { class_id: pre.c.class_id, payment_month: payMonth, payment_date: ymd(new Date()), amount: pre.due || '' },
      onSubmit: async v => {
        const cls = classById(Number(v.class_id)), month = v.payment_month;
        const ex = S.payments.find(p => p.student_id === studentId && p.class_id === cls.class_id && p.payment_month.startsWith(month));
        const total = Math.round(((ex ? Number(ex.amount_paid) : 0) + v.amount) * 100) / 100;
        const body = { student_id: studentId, class_id: cls.class_id, payment_month: `${month}-01`, amount_paid: total, payment_date: v.payment_date, status: total >= cls.fee ? 'Paid' : 'Partial' };
        if (ex) await api('PUT', `/payments/${ex.payment_id}`, body); else await api('POST', '/payments', body);
        payMonth = month;
        await refresh(ex ? 'Payment added to this month\'s record.' : 'Payment saved.');
      } });
  }
  function deletePayment(id) {
    const p = S.payments.find(x => x.payment_id === id);
    confirmDialog({ title: 'Delete this payment?', body: `<p>${money(p.amount_paid)} for ${esc(className(p.class_id))}, ${monthLabel(p.payment_month)}.</p><p>This can't be undone.</p>`,
      onConfirm: async () => { await api('DELETE', `/payments/${id}`); await refresh('Payment deleted.'); } });
  }

  /* -------------------------------------------------------------------- router */
  const views = {
    dashboard: viewDashboard, students: viewStudents, teachers: viewTeachers, subjects: viewSubjects, classes: viewClasses,
    fees: viewFees, timetable: viewTimetable, search: viewSearch, attendance: viewAttendance, payments: viewPayments,
  };
  const listTables = { students: studentsTable, teachers: teachersTable, subjects: subjectsTable, classes: classesTable };

  function parseHash() {
    const [view, arg = ''] = location.hash.replace(/^#/, '').split('/');
    route = { view: views[view] ? view : 'dashboard', arg };
  }
  function renderRoute() {
    document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('active', a.dataset.view === route.view));
    const el = $('#view');
    if (!S.loaded) {
      el.innerHTML = S.error
        ? `<div class="panel"><h2>Can't load data</h2><p class="warn" style="margin:8px 0">${esc(S.error)}</p><button class="btn" data-act="retry">Try again</button></div>`
        : '<div class="panel"><p class="empty">Loading…</p></div>';
      return;
    }
    el.innerHTML = views[route.view](route.arg);
    if (route.view === 'attendance' && !route.arg) lastSheetState = null;
  }
  async function start() {
    try { await loadAll(); } catch (err) { S.error = friendly(err); }
    renderRoute();
    checkReminders();
  }

  /* ------------------------------------------------------------------- events */
  const actions = {
    'close-dialog': () => closeDialog(),
    'close-reminder': () => closeReminder(),
    retry: () => { S.error = ''; renderRoute(); start(); },
    'add-student': addStudent, 'add-teacher': addTeacher, 'add-subject': addSubject, 'add-class': addClass,
    'edit-student': t => editStudent(+t.dataset.id), 'edit-teacher': t => editTeacher(+t.dataset.id),
    'edit-subject': t => editSubject(+t.dataset.id), 'edit-class': t => editClass(+t.dataset.id),
    'delete-student': t => deleteStudent(+t.dataset.id), 'delete-teacher': t => deleteTeacher(+t.dataset.id),
    'delete-subject': t => deleteSubject(+t.dataset.id), 'delete-class': t => deleteClass(+t.dataset.id),
    'edit-fee': t => editFee(+t.dataset.id), 'edit-time': t => editTime(+t.dataset.id),
    'class-students': t => classStudentsDialog(+t.dataset.id),
    'enroll-student': t => enrollStudentDialog(+t.dataset.id),
    unenroll: async t => {
      const sid = +t.dataset.student, cid = +t.dataset.class;
      try { await unenroll(sid, cid); } catch (err) { toast(friendly(err), true); return; }
      if (t.dataset.stay) { renderRoute(); toast('Removed from class.'); } else { classStudentsDialog(cid); renderRoute(); }
    },
    mark: t => markAttendance(+t.dataset.class, +t.dataset.student, t.dataset.status),
    'mark-all': async t => {
      const cid = +t.dataset.class, today = ymd(new Date());
      for (const s of studentsOfClass(cid)) if (!todaysRecord(cid, s.student_id, today)) await markAttendance(cid, s.student_id, 'Present');
    },
    'add-payment': t => addPayment(+t.dataset.id, t.dataset.class ? +t.dataset.class : null),
    'delete-payment': t => deletePayment(+t.dataset.id),
    'pick-month': t => { payMonth = t.dataset.month; renderRoute(); window.scrollTo(0, 0); },
    'cal-prev': () => { cal.m--; if (cal.m < 0) { cal.m = 11; cal.y--; } $('.panel').innerHTML = calendarHtml(); },
    'cal-next': () => { cal.m++; if (cal.m > 11) { cal.m = 0; cal.y++; } $('.panel').innerHTML = calendarHtml(); },
    'cal-today': () => { const n = new Date(); cal = { y: n.getFullYear(), m: n.getMonth() }; $('.panel').innerHTML = calendarHtml(); },
    'cal-day': t => showCalendarDay(t.dataset.date),
  };

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act]');
    if (t && actions[t.dataset.act]) {
      const keepLink = t.tagName === 'A' && t.getAttribute('href');
      if (!keepLink) e.preventDefault();
      actions[t.dataset.act](t);
    }
  });
  document.addEventListener('submit', async e => {
    const f = e.target;
    if (f.id === 'quick-search') { e.preventDefault(); const v = $('#quick-id').value; if (v) { location.hash = `#search/${v}`; $('#quick-id').value = ''; } }
    else if (f.id === 'search-form') { e.preventDefault(); location.hash = `#search/${f.elements.sid.value}`; }
    else if (f.id === 'pay-search-form') { e.preventDefault(); location.hash = `#payments/${f.elements.sid.value}`; }
    else if (f.id === 'enroll-by-id') {
      e.preventDefault();
      const cid = +f.dataset.class, sid = Number($('#enroll-id').value);
      if (!studentById(sid)) { classStudentsDialog(cid, `No student found with ID ${sid}.`); return; }
      try { const p = await enroll(sid, cid); classStudentsDialog(cid, p); renderRoute(); } catch (err) { classStudentsDialog(cid, friendly(err)); }
    }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.filter) { filters[t.dataset.filter] = t.value; $('#list-area').innerHTML = listTables[t.dataset.filter](); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'pay-month' && e.target.value) { payMonth = e.target.value; renderRoute(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#dialog').hidden) closeDialog(); else if (!$('#reminder').hidden) closeReminder();
  });
  [$('#dialog'), $('#reminder')].forEach(o => o.addEventListener('click', e => { if (e.target === o) { o === $('#dialog') ? closeDialog() : closeReminder(); } }));
  window.addEventListener('hashchange', () => { parseHash(); if ($('#dialog').hidden === false) closeDialog(); renderRoute(); window.scrollTo(0, 0); });

  /* A tick every 15 s: clock, class reminder, and unlock/lock of the open attendance sheet. */
  setInterval(() => {
    tickClock(); checkReminders();
    if (S.loaded && route.view === 'attendance' && route.arg && $('#dialog').hidden) {
      const c = classById(Number(route.arg));
      if (c && stateNow(c) !== lastSheetState) renderRoute();
    }
  }, 15000);

  tickClock(); parseHash(); renderRoute(); start();
})();
