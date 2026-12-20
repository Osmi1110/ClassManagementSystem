
const API_BASE = 'http://localhost:8080';

const state = {
  students: [],
  teachers: [],
  subjects: [],
  classes: []
};

const config = {
  students: {
    endpoint: '/student',
    id: 'student_id',
    title: 'student',
    fields: [
      ['student_name', 'Name', 'text', true],
      ['age', 'Age', 'number', true],
      ['grade', 'Grade', 'number', true],
      ['phone_no', 'Phone', 'tel', false]
    ]
  },

  teachers: {
    endpoint: '/teachers',
    id: 'teacher_id',
    title: 'teacher',
    fields: [
      ['teacher_name', 'Name', 'text', true],
      ['phone_no', 'Phone', 'tel', false]
    ]
  },

  subjects: {
    endpoint: '/subject',
    id: 'subject_id',
    title: 'subject',
    fields: [
      ['subject_name', 'Subject name', 'text', true]
    ]
  },

  classes: {
    endpoint: '/classes',
    id: 'class_id',
    title: 'class',
    fields: [
      ['class_name', 'Class name', 'text', true],
      ['subject_id', 'Subject', 'select-subject', true],
      ['teacher_id', 'Teacher', 'select-teacher', true],
      ['grade', 'Grade', 'number', true],
      ['day_of_week', 'Day of week', 'select-day', true],
      ['start_time', 'Start time', 'time', true],
      ['end_time', 'End time', 'time', true],
      ['monthly_fee', 'Monthly Fee (Rs.)', 'number', true]
    ]
  }
};

let currentType = null;
let editingId = null;

const $ = selector => document.querySelector(selector);

const escapeHtml = value =>
  String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));


// ========================================
// API REQUEST
// ========================================

async function request(path, options = {}) {
  const response = await fetch(API_BASE + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `Request failed (${response.status})`);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}


// ========================================
// NOTIFICATIONS
// ========================================

function notify(message) {
  const toast = $('#toast');

  if (!toast) return;

  toast.textContent = message;
  toast.classList.add('show');

  clearTimeout(notify.timer);

  notify.timer = setTimeout(
    () => toast.classList.remove('show'),
    2800
  );
}


// ========================================
// CONNECTION STATUS
// ========================================

function setConnection(online) {
  const el = $('#connectionStatus');

  if (!el) return;

  el.className = `connection ${online ? 'online' : 'offline'}`;

  el.innerHTML = `<i></i>${
    online ? 'Backend connected' : 'Backend not connected'
  }`;
}


// ========================================
// LOAD ALL DATA
// ========================================

async function loadAll() {
  const types = Object.keys(config);

  const results = await Promise.allSettled(
    types.map(type => request(config[type].endpoint))
  );

  let anySuccess = false;

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      state[types[index]] = Array.isArray(result.value)
        ? result.value
        : [];

      anySuccess = true;
    } else {
      state[types[index]] = [];

      console.error(
        `Could not load ${types[index]}:`,
        result.reason
      );
    }
  });

  setConnection(anySuccess);
  renderAll();
}


// ========================================
// RENDER ALL
// ========================================

function renderAll() {
  $('#studentCount').textContent = state.students.length;
  $('#teacherCount').textContent = state.teachers.length;
  $('#subjectCount').textContent = state.subjects.length;
  $('#classCount').textContent = state.classes.length;

  renderTable('students');
  renderTable('teachers');
  renderTable('subjects');
  renderTable('classes');

  renderWeek();
}


// ========================================
// TABLE ACTION BUTTONS
// ========================================

function actionButtons(type, id) {
  return `
    <button class="action-btn"
      data-edit="${type}"
      data-id="${id}">
      Edit
    </button>

    <button class="action-btn delete"
      data-delete="${type}"
      data-id="${id}">
      Delete
    </button>
  `;
}


// ========================================
// RENDER TABLES
// ========================================

function renderTable(type) {
  const body = document.getElementById(`${type}Table`);

  if (!body) return;

  const query = document
    .querySelector(`[data-search="${type}"]`)
    ?.value.trim().toLowerCase() || '';

  const rows = state[type].filter(item =>
    JSON.stringify(item).toLowerCase().includes(query)
  );

  if (!rows.length) {
    const colspan = {
      students: 6,
      teachers: 4,
      subjects: 3,
      classes: 9
    };

    body.innerHTML = `
      <tr>
        <td class="empty-row" colspan="${colspan[type]}">
          ${
            query
              ? 'No matching records found.'
              : 'No records yet. Use the Add button to create one.'
          }
        </td>
      </tr>
    `;

    return;
  }

  body.innerHTML = rows.map(item => {
    if (type === 'students') {
      return `
        <tr>
          <td>${item.student_id}</td>
          <td>${escapeHtml(item.student_name)}</td>
          <td>${item.age ?? ''}</td>
          <td>${item.grade ?? ''}</td>
          <td>${escapeHtml(item.phone_no)}</td>
          <td>${actionButtons(type, item.student_id)}</td>
        </tr>
      `;
    }

    if (type === 'teachers') {
      return `
        <tr>
          <td>${item.teacher_id}</td>
          <td>${escapeHtml(item.teacher_name)}</td>
          <td>${escapeHtml(item.phone_no)}</td>
          <td>${actionButtons(type, item.teacher_id)}</td>
        </tr>
      `;
    }

    if (type === 'subjects') {
      return `
        <tr>
          <td>${item.subject_id}</td>
          <td>${escapeHtml(item.subject_name)}</td>
          <td>${actionButtons(type, item.subject_id)}</td>
        </tr>
      `;
    }

    return `
      <tr>
        <td>${item.class_id}</td>
        <td>${escapeHtml(item.class_name)}</td>
        <td>${item.subject_id}</td>
        <td>${item.teacher_id}</td>
        <td>${item.grade}</td>
        <td>${escapeHtml(item.day_of_week)}</td>
        <td>
          ${escapeHtml(item.start_time)}
          –
          ${escapeHtml(item.end_time)}
        </td>
        <td>
          Rs. ${Number(item.monthly_fee || 0).toFixed(2)}
        </td>
        <td>${actionButtons(type, item.class_id)}</td>
      </tr>
    `;
  }).join('');
}


// ========================================
// WEEKLY SCHEDULE
// ========================================

function renderWeek() {
  const days = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday'
  ];

  $('#weekGrid').innerHTML = days.map(day => {
    const items = state.classes.filter(c =>
      String(c.day_of_week || '')
        .trim()
        .toLowerCase() === day.toLowerCase()
    );

    return `
      <div class="day-card">
        <div class="day-name">${day}</div>

        <div class="day-content">
          ${
            items.length
              ? items.map(c => `
                  <div class="class-chip">
                    <b>${escapeHtml(c.class_name)}</b>
                    <br>
                    ${escapeHtml(c.start_time)}
                    –
                    ${escapeHtml(c.end_time)}
                  </div>
                `).join('')
              : '<span class="empty-day">No classes</span>'
          }
        </div>
      </div>
    `;
  }).join('');
}


// ========================================
// PAGE NAVIGATION
// ========================================

function showPage(page) {
  document.querySelectorAll('.page').forEach(section =>
    section.classList.remove('active')
  );

  document.querySelectorAll('.nav-link').forEach(button =>
    button.classList.toggle(
      'active',
      button.dataset.page === page
    )
  );

  const pageElement = $(`#${page}Page`);

  if (pageElement) {
    pageElement.classList.add('active');
  }

  $('#pageTitle').textContent =
    page[0].toUpperCase() + page.slice(1);
}


// ========================================
// FORM FIELDS
// ========================================

function fieldMarkup(field, item = {}) {
  const [key, label, type, required] = field;

  const value = item[key] ?? '';
  const req = required ? 'required' : '';

  if (type === 'select-day') {
    return `
      <div class="field">
        <label for="field-${key}">${label}</label>

        <select id="field-${key}" name="${key}" ${req}>
          <option value="">Select day</option>

          ${
            [
              'Monday',
              'Tuesday',
              'Wednesday',
              'Thursday',
              'Friday',
              'Saturday',
              'Sunday'
            ].map(day => `
              <option value="${day}"
                ${value === day ? 'selected' : ''}>
                ${day}
              </option>
            `).join('')
          }
        </select>
      </div>
    `;
  }

  if (type === 'select-subject' || type === 'select-teacher') {
    const source = type === 'select-subject'
      ? state.subjects
      : state.teachers;

    const idKey = type === 'select-subject'
      ? 'subject_id'
      : 'teacher_id';

    const labelKey = type === 'select-subject'
      ? 'subject_name'
      : 'teacher_name';

    return `
      <div class="field">
        <label for="field-${key}">${label}</label>

        <select id="field-${key}" name="${key}" ${req}>
          <option value="">
            Select ${
              type === 'select-subject'
                ? 'subject'
                : 'teacher'
            }
          </option>

          ${
            source.map(row => `
              <option value="${row[idKey]}"
                ${
                  String(value) === String(row[idKey])
                    ? 'selected'
                    : ''
                }>
                ${escapeHtml(row[labelKey])}
              </option>
            `).join('')
          }
        </select>
      </div>
    `;
  }

  // STUDENT GRADE VALIDATION

  let extraAttributes = '';

  if (key === 'grade' && currentType === 'students') {
    extraAttributes = `
      min="1"
      max="13"
      step="1"
      inputmode="numeric"
      
    `;
  }

  // PHONE NUMBER: NUMBERS ONLY

  if (key === 'phone_no') {
    extraAttributes = `
      maxlength="10"
      minlength="10"
      pattern="[0-9]{10}"
      inputmode="numeric"
      
      oninput="this.value = this.value.replace(/[^0-9]/g, '').slice(0, 10)"
    `;
  }

  return `
    <div class="field">
      <label for="field-${key}">${label}</label>

      <input
        id="field-${key}"
        name="${key}"
        type="${type === 'tel' ? 'text' : type}"
        value="${escapeHtml(value)}"
        ${req}
        ${extraAttributes}
        ${
          type === 'number' && key !== 'grade'
            ? 'min="0" step="0.01"'
            : ''
        }
      >
    </div>
  `;
}


// ========================================
// OPEN ADD / EDIT FORM
// ========================================

function openForm(type, item = null) {
  currentType = type;

  editingId = item
    ? item[config[type].id]
    : null;

  $('#modalTitle').textContent =
    `${item ? 'Edit' : 'Add'} ${config[type].title}`;

  $('#formFields').innerHTML =
    config[type].fields
      .map(field => fieldMarkup(field, item || {}))
      .join('');

  $('#modalBackdrop').hidden = false;
}


// ========================================
// CLOSE FORM
// ========================================

function closeForm() {
  $('#modalBackdrop').hidden = true;
  $('#recordForm').reset();

  currentType = null;
  editingId = null;
}


// ========================================
// SAVE RECORD
// ========================================

async function saveRecord(event) {
  event.preventDefault();

  if (!currentType) return;

  // STUDENT GRADE VALIDATION

  if (currentType === 'students') {
    const gradeInput = $('#field-grade');
    const grade = Number(gradeInput.value);

    if (
      !Number.isInteger(grade) ||
      grade < 1 ||
      grade > 13
    ) {
      notify('Grade must be between 1 and 13.');
      gradeInput.focus();
      return;
    }
  }

  // PHONE VALIDATION FOR STUDENTS AND TEACHERS

  const phoneInput = $('#field-phone_no');

  if (phoneInput) {
    const phone = phoneInput.value.trim();

    if (
      phone !== '' &&
      !/^[0-9]{10}$/.test(phone)
    ) {
      notify('Phone number must contain exactly 10 digits.');
      phoneInput.focus();
      return;
    }
  }

  const values = Object.fromEntries(
    new FormData(event.currentTarget).entries()
  );

  config[currentType].fields.forEach(([key, , type]) => {
    if (
      type === 'number' ||
      type === 'select-subject' ||
      type === 'select-teacher'
    ) {
      values[key] = Number(values[key]);
    }
  });

  const endpoint = config[currentType].endpoint;
  const wasEditing = editingId !== null;

  const url = wasEditing
    ? `${endpoint}/${editingId}`
    : endpoint;

  try {
    await request(url, {
      method: wasEditing ? 'PUT' : 'POST',
      body: JSON.stringify(values)
    });

    closeForm();
    await loadAll();

    notify(
      wasEditing
        ? 'Record updated successfully.'
        : 'Record added successfully.'
    );

  } catch (error) {
    notify(`Could not save: ${error.message}`);
    console.error(error);
  }
}


// ========================================
// DELETE RECORD
// ========================================

async function deleteRecord(type, id) {
  if (!confirm('Are you sure you want to delete this record?')) {
    return;
  }

  try {
    await request(
      `${config[type].endpoint}/${id}`,
      { method: 'DELETE' }
    );

    await loadAll();
    notify('Record deleted successfully.');

  } catch (error) {
    notify(`Could not delete: ${error.message}`);
    console.error(error);
  }
}


// ========================================
// STUDENT ID SEARCH
// ========================================

async function searchStudent() {
  const input = $('#studentIdSearch');
  const message = $('#studentSearchMessage');

  if (!input || !message) return;

  const studentId = Number(input.value);

  if (!studentId || studentId <= 0) {
    message.textContent = 'Please enter a valid Student ID.';
    notify('Please enter a valid Student ID.');
    return;
  }

  try {
    message.textContent = 'Searching...';

    const student = state.students.find(
      s => Number(s.student_id) === studentId
    );

    if (!student) {
      message.textContent = 'Student not found.';
      notify('Student not found.');
      return;
    }

    const [allPayments, allAttendance] = await Promise.all([
      request('/payments'),
      request('/attendance')
    ]);

    const payments = (
      Array.isArray(allPayments) ? allPayments : []
    ).filter(p => Number(p.student_id) === studentId);

    const attendance = (
      Array.isArray(allAttendance) ? allAttendance : []
    ).filter(a => Number(a.student_id) === studentId);

    const classIds = new Set([
      ...payments.map(p => Number(p.class_id)),
      ...attendance.map(a => Number(a.class_id))
    ]);

    const studentClasses = state.classes.filter(
      c => classIds.has(Number(c.class_id))
    );

    showStudentDetails(
      student,
      studentClasses,
      payments,
      attendance
    );

    message.textContent =
      `Student found: ${student.student_name}`;

  } catch (error) {
    console.error('Student search error:', error);

    message.textContent = 'Could not load student information.';
    notify('Error loading student details.');
  }
}


// ========================================
// STUDENT DETAILS POPUP
// ========================================

function showStudentDetails(
  student,
  classes,
  payments,
  attendance
) {
  let modal = $('#studentDetailsModal');

  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'studentDetailsModal';
    document.body.appendChild(modal);
  }

  // RELATED CLASS ROWS

  const classRows = classes.length
    ? classes.map(c => `
        <tr style="
          background:#ffffff;
          color:#26345e;
        ">
          <td>${c.class_id}</td>
          <td>${escapeHtml(c.class_name)}</td>
          <td>${c.grade}</td>
          <td>${escapeHtml(c.day_of_week)}</td>
          <td>
            ${escapeHtml(c.start_time)}
            -
            ${escapeHtml(c.end_time)}
          </td>
          <td>
            Rs. ${Number(c.monthly_fee || 0).toFixed(2)}
          </td>
        </tr>
      `).join('')
    : `
        <tr style="background:#ffffff;">
          <td colspan="6" style="padding:15px;">
            No related classes found.
          </td>
        </tr>
      `;

  // PAYMENT ROWS

  const paymentRows = payments.length
    ? payments.map(p => `
        <tr style="
          background:#ffffff;
          color:#26345e;
        ">
          <td>${p.payment_id}</td>
          <td>${p.class_id}</td>
          <td>${escapeHtml(p.payment_month)}</td>
          <td>
            Rs. ${Number(p.amount_paid || 0).toFixed(2)}
          </td>
          <td>${escapeHtml(p.payment_date || '-')}</td>
          <td>${escapeHtml(p.status || '-')}</td>
        </tr>
      `).join('')
    : `
        <tr style="background:#ffffff;">
          <td colspan="6" style="padding:15px;">
            No payment records found.
          </td>
        </tr>
      `;

  // ATTENDANCE ROWS

  const attendanceRows = attendance.length
    ? attendance.map(a => `
        <tr style="
          background:#ffffff;
          color:#26345e;
        ">
          <td>${a.attendance_id}</td>
          <td>${a.class_id}</td>
          <td>${escapeHtml(a.attendance_date)}</td>
          <td>${escapeHtml(a.status)}</td>
        </tr>
      `).join('')
    : `
        <tr style="background:#ffffff;">
          <td colspan="4" style="padding:15px;">
            No attendance records found.
          </td>
        </tr>
      `;

  const totalPaid = payments.reduce(
    (total, p) => total + Number(p.amount_paid || 0),
    0
  );

  modal.innerHTML = `
    <div style="
      position:fixed;
      inset:0;
      background:rgba(20,30,60,0.65);
      z-index:9999;
      display:flex;
      justify-content:center;
      align-items:center;
      padding:20px;
      overflow-y:auto;
    ">

      <div style="
        background:#ffffff;
        width:100%;
        max-width:950px;
        max-height:90vh;
        overflow-y:auto;
        border-radius:15px;
        padding:25px;
        color:#26345e;
        box-shadow:0 15px 50px rgba(0,0,0,0.2);
      ">

        <div style="
          display:flex;
          justify-content:space-between;
          align-items:center;
          margin-bottom:20px;
        ">

          <div>
            <h2 style="margin:0;color:#2563EB;">
              Student Details
            </h2>

            <p style="color:#77819a;margin-top:5px;">
              Student ID: ${student.student_id}
            </p>
          </div>

          <button
            id="closeStudentDetails"
            style="
              background:#2563EB;
              color:#ffffff;
              border:none;
              padding:10px 16px;
              border-radius:8px;
              cursor:pointer;
            "
          >
            Close
          </button>

        </div>

        <!-- PERSONAL INFORMATION -->

        <h3>Personal Information</h3>

        <div style="
          border:1px solid #dbe3ef;
          border-radius:10px;
          overflow:hidden;
          margin-top:12px;
        ">

          <div style="
            display:grid;
            grid-template-columns:repeat(4, minmax(0, 1fr));
            background:#EFF6FF;
            color:#26345e;
            padding:16px 18px;
            font-weight:600;
            gap:12px;
          ">
            <div>Name</div>
            <div>Age</div>
            <div>Grade</div>
            <div>Phone</div>
          </div>

          <div style="
            display:grid;
            grid-template-columns:repeat(4, minmax(0, 1fr));
            background:#ffffff;
            color:#26345e;
            padding:18px;
            gap:12px;
            border-top:1px solid #e4e8f2;
          ">
            <div>${escapeHtml(student.student_name)}</div>
            <div>${student.age ?? '-'}</div>
            <div>${student.grade ?? '-'}</div>
            <div>${escapeHtml(student.phone_no || '-')}</div>
          </div>

        </div>

        <!-- RELATED CLASSES -->

        <h3 style="margin-top:25px;">
          Related Classes
        </h3>

        <div style="
          overflow-x:auto;
          border:1px solid #dbe3ef;
          border-radius:10px;
          margin-top:12px;
        ">

          <table style="
            width:100%;
            border-collapse:collapse;
            background:#ffffff;
          ">

            <thead style="
              background:#2563EB;
              color:#ffffff;
            ">
              <tr>
                <th style="padding:15px;">ID</th>
                <th style="padding:15px;">Class</th>
                <th style="padding:15px;">Grade</th>
                <th style="padding:15px;">Day</th>
                <th style="padding:15px;">Time</th>
                <th style="padding:15px;">Monthly Fee</th>
              </tr>
            </thead>

            <tbody>
              ${classRows}
            </tbody>

          </table>
        </div>

        <!-- PAYMENT HISTORY -->

        <h3 style="margin-top:25px;">
          Payment History
        </h3>

        <p>
          <b>Total recorded payments:</b>
          Rs. ${totalPaid.toFixed(2)}
        </p>

        <div style="
          overflow-x:auto;
          border:1px solid #dbe3ef;
          border-radius:10px;
          margin-top:12px;
        ">

          <table style="
            width:100%;
            border-collapse:collapse;
            background:#ffffff;
          ">

            <thead style="
              background:#2563EB;
              color:#ffffff;
            ">
              <tr>
                <th style="padding:15px;">Payment ID</th>
                <th style="padding:15px;">Class ID</th>
                <th style="padding:15px;">Month</th>
                <th style="padding:15px;">Amount</th>
                <th style="padding:15px;">Payment Date</th>
                <th style="padding:15px;">Status</th>
              </tr>
            </thead>

            <tbody>
              ${paymentRows}
            </tbody>

          </table>
        </div>

        <!-- ATTENDANCE HISTORY -->

        <h3 style="margin-top:25px;">
          Attendance History
        </h3>

        <div style="
          overflow-x:auto;
          border:1px solid #dbe3ef;
          border-radius:10px;
          margin-top:12px;
        ">

          <table style="
            width:100%;
            border-collapse:collapse;
            background:#ffffff;
          ">

            <thead style="
              background:#2563EB;
              color:#ffffff;
            ">
              <tr>
                <th style="padding:15px;">Attendance ID</th>
                <th style="padding:15px;">Class ID</th>
                <th style="padding:15px;">Date</th>
                <th style="padding:15px;">Status</th>
              </tr>
            </thead>

            <tbody>
              ${attendanceRows}
            </tbody>

          </table>
        </div>

      </div>
    </div>
  `;

  // CLOSE BUTTON

  $('#closeStudentDetails').addEventListener('click', () => {
    modal.innerHTML = '';
  });

  // CLOSE WHEN CLICKING OUTSIDE

  modal.firstElementChild.addEventListener('click', event => {
    if (event.target === modal.firstElementChild) {
      modal.innerHTML = '';
    }
  });
}


// ========================================
// NAVIGATION AND CRUD EVENTS
// ========================================

document.addEventListener('click', event => {
  const nav = event.target.closest('[data-page]');

  if (nav) {
    return showPage(nav.dataset.page);
  }

  const add = event.target.closest('[data-add]');

  if (add) {
    return openForm(add.dataset.add);
  }

  const edit = event.target.closest('[data-edit]');

  if (edit) {
    const item = state[edit.dataset.edit].find(row =>
      String(row[config[edit.dataset.edit].id]) === edit.dataset.id
    );

    if (item) {
      openForm(edit.dataset.edit, item);
    }
  }

  const del = event.target.closest('[data-delete]');

  if (del) {
    deleteRecord(del.dataset.delete, del.dataset.id);
  }
});


// ========================================
// TABLE SEARCH
// ========================================

document.querySelectorAll('[data-search]').forEach(input => {
  input.addEventListener('input', () =>
    renderTable(input.dataset.search)
  );
});


// ========================================
// FORM EVENTS
// ========================================

$('#recordForm').addEventListener('submit', saveRecord);

$('#closeModal').addEventListener('click', closeForm);

$('#cancelModal').addEventListener('click', closeForm);

$('#modalBackdrop').addEventListener('click', event => {
  if (event.target === $('#modalBackdrop')) {
    closeForm();
  }
});


// ========================================
// STUDENT ID SEARCH EVENTS
// ========================================

const studentSearchButton = $('#studentSearchBtn');
const studentIdInput = $('#studentIdSearch');

if (studentSearchButton) {
  studentSearchButton.addEventListener('click', searchStudent);
}

if (studentIdInput) {
  studentIdInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      searchStudent();
    }
  });
}


// ========================================
// START APPLICATION
// ========================================

loadAll();
