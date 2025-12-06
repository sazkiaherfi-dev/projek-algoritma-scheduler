// script.js - Logika Dashboard, Jadwal, dan Tugas
// Mengelola data dan interaksi untuk dashboard.html

// --- Initial Data Load on Start ---
document.addEventListener("DOMContentLoaded", () => {
  // Only call page-specific loaders when their expected elements exist.
  if (document.getElementById("schedule-list") || document.getElementById("matkulName")) {
    loadSchedules();
  }

  if (document.getElementById("task-list") || document.getElementById("tugasPel")) {
    loadTasks();
  }

  // updateOverview is safe — it will internally check for required elements
  updateOverview();
});

// --- Utility Functions ---
function getSavedData(key) {
  // Mengambil data dari localStorage atau mengembalikan array kosong
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function saveData(key, data) {
  // Menyimpan data ke localStorage
  localStorage.setItem(key, JSON.stringify(data));
}

function formatDate(dateString) {
  // Mengubah format YYYY-MM-DD menjadi DD/MM/YYYY
  if (!dateString) return "";
  const [year, month, day] = dateString.split("-");
  return `${day}/${month}/${year}`;
}

// Menampilkan form input saat tombol Quick Action diklik
function showInput(type) {
  const formId =
    type === "schedule" ? "schedule-input-form" : "assignment-input-form";
  const form = document.getElementById(formId);
  form.classList.toggle("hidden");
}

// --- 4.b) Overview Logic ---

function updateOverview() {
  const tasks = getSavedData("tasks");
  const schedules = getSavedData("schedules");

  // Hitung Tugas Belum Selesai
  const pendingCount = tasks.filter((t) => !t.done).length;
  const pendingEl = document.getElementById("pending-tasks-count");
  const pendingDetailEl = document.getElementById("pending-tasks-detail");
  if (pendingEl) pendingEl.textContent = pendingCount;
  if (pendingDetailEl) {
    if (pendingCount > 0) {
      const pendingTasks = tasks.filter(t => !t.done);
      const taskNames = pendingTasks.slice(0,2).map(t=>t.name).join(', ');
      const moreText = pendingTasks.length > 2 ? ` +${pendingTasks.length - 2} lagi` : '';
      pendingDetailEl.textContent = taskNames ? taskNames + moreText : 'Tidak ada tugas tertunda';
    } else {
      pendingDetailEl.textContent = 'Semua tugas selesai! 🎉';
    }
  }

  // Cari Jadwal Terdekat (Logika sederhana)
  const today = new Date().toLocaleDateString("id-ID", { weekday: "long" });
  const todaySchedules = schedules.filter(
    (s) => s.day && s.day.toLowerCase() === today.toLowerCase()
  );

  if (todaySchedules.length > 0) {
    todaySchedules.sort((a, b) => (a.time||'').localeCompare(b.time||''));
    const closest = todaySchedules[0];
    const closestInfoEl = document.getElementById("closest-schedule-info");
    const closestTimeEl = document.getElementById("closest-schedule-time");
    if (closestInfoEl) closestInfoEl.textContent = `${closest.subject}`;
    if (closestTimeEl) closestTimeEl.textContent = `${closest.time || ''} - Hari ini`;
  } else {
    const closestInfoEl = document.getElementById("closest-schedule-info");
    const closestTimeEl = document.getElementById("closest-schedule-time");
    if (closestInfoEl) closestInfoEl.textContent = "Tidak ada jadwal hari ini";
    if (closestTimeEl) closestTimeEl.textContent = "";
  }

  // Populate dashboard preview lists (if present)
  renderDashboardTasks(tasks);
  renderDashboardSchedules(schedules);
}

// =======================================================================
// --- 5. Logika Jadwal Mata Pelajaran ---
// =======================================================================

function createScheduleRow(schedule, index) {
  const row = document.createElement("tr");
  // Simpan index dari array schedules asli agar delete/edit berfungsi
  row.dataset.originalIndex = index;
  row.innerHTML = `
        <td>${schedule.day}</td>
        <td>${schedule.time}</td>
        <td>${schedule.subject}</td>
        <td>${schedule.notes}</td>
        <td>
            <button class="action-btn edit-btn" onclick="editSchedule(${index})">Edit</button>
            <button class="action-btn delete-btn" onclick="deleteSchedule(${index})">Delete</button>
        </td>
    `;
  return row;
}

function loadSchedules() {
  const schedules = getSavedData("schedules");
  const tableBody = document.getElementById("schedule-list");
  const matkulFilter = document.getElementById("task-matkul-filter");

  if (!tableBody) return; // nothing to render on this page
  // Apply filter UI if present (all / today / specific day / week)
  const filterEl = document.getElementById('schedule-filter');
  const filterDayEl = document.getElementById('schedule-filter-day');
  let toRender = schedules.slice();
  if (filterEl) {
    const mode = filterEl.value;
    if (mode === 'today') {
      const today = new Date().toLocaleDateString('id-ID', { weekday: 'long' });
      toRender = toRender.filter(s => s.day && s.day.toLowerCase() === today.toLowerCase());
    } else if (mode === 'day' && filterDayEl && filterDayEl.value) {
      const sel = filterDayEl.value;
      toRender = toRender.filter(s => s.day && s.day.toLowerCase() === sel.toLowerCase());
    } else if (mode === 'week') {
      // weekly view shows all scheduled days (same as all for recurring weekly schedules)
      toRender = schedules.slice();
    }
  }

  tableBody.innerHTML = '';
  const uniqueSubjects = new Set();
  toRender.forEach((s) => {
    // find original index to keep edit/delete working
    const origIndex = schedules.findIndex(ss => ss.subject === s.subject && ss.day === s.day && ss.time === s.time && ss.notes === s.notes);
    const indexToUse = origIndex !== -1 ? origIndex : 0;
    tableBody.appendChild(createScheduleRow(s, indexToUse));
    if (s.subject) uniqueSubjects.add(s.subject);
  });

  // Populate mata kuliah filter (if present on page)
  if (matkulFilter) {
    matkulFilter.innerHTML = '<option value="all">Semua Mata Pelajaran</option>';
    uniqueSubjects.forEach((subject) => {
      const option = document.createElement("option");
      option.value = subject;
      option.textContent = subject;
      matkulFilter.appendChild(option);
    });
  }
}

function addSchedule() {
  const subjectEl = document.getElementById("matkulName");
  const dayEl = document.getElementById("matkulDay");
  const timeEl = document.getElementById("matkulTime");
  const notesEl = document.getElementById("matkulKet");

  if (!subjectEl || !dayEl || !timeEl) {
    alert("Form jadwal tidak ditemukan pada halaman ini.");
    return;
  }

  const subject = subjectEl.value.trim();
  const day = dayEl.value.trim();
  const time = timeEl.value.trim();
  const notes = notesEl ? notesEl.value.trim() : "";

  if (!subject || !day || !time) {
    alert("Nama Mata Pelajaran, Hari, dan Jam wajib diisi!");
    return;
  }

  const schedules = getSavedData("schedules");

  // Check if editing existing entry
  const schedForm = document.getElementById("schedule-input-form");
  const editIndex = schedForm ? schedForm.dataset.editIndex : null;
  if (editIndex !== undefined && editIndex !== null && editIndex !== '') {
    const idx = parseInt(editIndex,10);
    if (!isNaN(idx) && schedules[idx]) {
      schedules[idx] = { subject, day, time, notes };
      saveData('schedules', schedules);
    }
    // clear edit state
    if (schedForm) { delete schedForm.dataset.editIndex; }
    const saveBtn = document.getElementById('schedule-save-btn'); if (saveBtn) saveBtn.textContent = 'Simpan';
  } else {
    schedules.push({ subject, day, time, notes });
    saveData("schedules", schedules);
  }

  // Reload dan reset form
  loadSchedules();
  if (schedForm) {
    schedForm.classList.add("hidden");
    // reset inputs
    subjectEl.value = '';
    dayEl.value = '';
    timeEl.value = '';
    if (notesEl) notesEl.value = '';
  }
  updateOverview();
}

function deleteSchedule(id) {
  if (!confirm("Yakin ingin menghapus jadwal ini?")) return;

  let schedules = getSavedData("schedules");
  schedules.splice(id, 1);
  saveData("schedules", schedules);
  loadSchedules();
  updateOverview();
}

// Edit schedule: prefill form and set edit index
function editSchedule(id) {
  const schedules = getSavedData('schedules');
  if (!schedules[id]) { alert('Jadwal tidak ditemukan'); return; }
  const s = schedules[id];
  const schedForm = document.getElementById('schedule-input-form');
  if (!schedForm) { alert('Form jadwal tidak tersedia di halaman ini'); return; }
  document.getElementById('matkulName').value = s.subject || '';
  document.getElementById('matkulDay').value = s.day || '';
  document.getElementById('matkulTime').value = s.time || '';
  document.getElementById('matkulKet').value = s.notes || '';
  schedForm.dataset.editIndex = id;
  const saveBtn = document.getElementById('schedule-save-btn'); if (saveBtn) saveBtn.textContent = 'Simpan Perubahan';
  // ensure form visible
  schedForm.classList.remove('hidden');
}

function onScheduleFilterChange(){
  const sel = document.getElementById('schedule-filter');
  const daySel = document.getElementById('schedule-filter-day');
  if (!sel) return;
  if (sel.value === 'day') {
    if (daySel) daySel.style.display = 'inline-block';
  } else {
    if (daySel) daySel.style.display = 'none';
    // auto apply for 'today' and 'all' and 'week'
    applyScheduleFilter();
  }
}

function applyScheduleFilter(){
  loadSchedules();
}

function filterSchedules() {
  // Implementasi filter: Logika filter di sini sangat kompleks karena memerlukan
  // perhitungan tanggal dan hari yang rumit di Vanilla JS.
  alert(
    "Fitur filter jadwal ('Hari Ini' dan 'Per Minggu') belum sepenuhnya diimplementasikan. Tampilan saat ini adalah 'Semua' jadwal."
  );
  loadSchedules();
}

// =======================================================================
// --- 6. Logika Penjadwalan Tugas ---
// =======================================================================

function createStatusIndicator(isDone) {
  const statusText = isDone ? "Selesai" : "Belum Selesai";
  const statusClass = isDone ? "status-done" : "status-pending";

  return `<span class="status-indicator ${statusClass}">${statusText}</span>`;
}

function createTaskRow(task, index) {
  const row = document.createElement("tr");
  row.dataset.originalIndex = index;
  // Tambahkan class 'done' untuk efek abu-abu muda (Poin 6 Note)
  if (task.done) {
    row.classList.add("task-row", "done");
  } else {
    row.classList.add("task-row");
  }

  row.innerHTML = `
        <td>${task.subject}</td>
        <td>${task.name}</td>
        <td onclick="toggleTaskStatus(${index})">${createStatusIndicator(
    task.done
  )}</td>
        <td>${formatDate(task.deadline)}</td>
        <td>${task.notes}</td>
        <td>
            <button class="action-btn edit-btn" onclick="editTask(${index})">Edit</button>
            <button class="action-btn delete-btn" onclick="deleteTask(${index})">Delete</button>
        </td>
    `;
  return row;
}

function loadTasks() {
  // Memuat data tanpa filter, kemudian menjalankan filter untuk tampilan awal
  const tasks = getSavedData("tasks");
  const tableBody = document.getElementById("task-list");
  if (!tableBody) return; // nothing to render on this page
  tableBody.innerHTML = "";

  tasks.forEach((t, index) => {
    tableBody.appendChild(createTaskRow(t, index));
  });
  updateOverview();
}

function addTask() {
  const subjEl = document.getElementById("tugasPel");
  const nameEl = document.getElementById("tugasName");
  const deadlineEl = document.getElementById("tugasDeadline");
  const notesEl = document.getElementById("tugasKet");

  if (!subjEl || !nameEl || !deadlineEl) {
    alert("Form tugas tidak ditemukan pada halaman ini.");
    return;
  }

  const subject = subjEl.value.trim();
  const name = nameEl.value.trim();
  const deadline = deadlineEl.value; // YYYY-MM-DD
  const notes = notesEl ? notesEl.value.trim() : "";

  if (!subject || !name || !deadline) {
    alert("Mata Pelajaran, Nama Tugas, dan Deadline wajib diisi!");
    return;
  }

  const tasks = getSavedData("tasks");
  tasks.push({ subject, name, deadline, notes, done: false });
  saveData("tasks", tasks);

  // Reload dan reset form
  loadTasks();
  const assignForm = document.getElementById("assignment-input-form");
  if (assignForm) assignForm.classList.add("hidden");
}

function toggleTaskStatus(id) {
  let tasks = getSavedData("tasks");
  // Poin 6 Note: Jika diklik, status berubah dari Belum Selesai menjadi Selesai.
  tasks[id].done = !tasks[id].done;
  saveData("tasks", tasks);
  loadTasks();
}

function deleteTask(id) {
  if (!confirm("Yakin ingin menghapus tugas ini?")) return;

  let tasks = getSavedData("tasks");
  tasks.splice(id, 1);
  saveData("tasks", tasks);
  loadTasks();
}

// Logika Filter Tugas (Poin 6.b)
function filterTasks() {
  const statusFilterEl = document.getElementById("task-status-filter");
  const deadlineFilterEl = document.getElementById("task-deadline-filter");
  const matkulFilterEl = document.getElementById("task-matkul-filter");
  const statusFilter = statusFilterEl ? statusFilterEl.value : 'all';
  const deadlineFilter = deadlineFilterEl ? deadlineFilterEl.value : 'all';
  const matkulFilter = matkulFilterEl ? matkulFilterEl.value : 'all';
  const originalTasks = getSavedData("tasks");
  const tableBody = document.getElementById("task-list");
  tableBody.innerHTML = "";
  // Determine deadline value (accept either 'deadline' or 'duedate')
  function getDeadlineDate(task) {
    const d = task.deadline || task.duedate || task.dueDate || '';
    if (!d) return null;
    // parse as local date to avoid timezone issues
    return new Date(d + 'T00:00:00');
  }

  let filteredTasks = originalTasks.filter((task) => {
    // Filter berdasarkan Status
    const statusMatch =
      statusFilter === "all" ||
      (statusFilter === "pending" && !task.done) ||
      (statusFilter === "done" && task.done);

    // Filter berdasarkan Mata Kuliah
    const matkulMatch = matkulFilter === "all" || task.subject === matkulFilter;

    // Filter berdasarkan Deadline
    let deadlineMatch = true;
    if (deadlineFilter === 'nearest') {
      const dl = getDeadlineDate(task);
      if (!dl) deadlineMatch = false;
      else {
        const today = new Date();
        today.setHours(0,0,0,0);
        const max = new Date(today);
        max.setDate(max.getDate() + 7);
        deadlineMatch = dl >= today && dl <= max;
      }
    }

    return statusMatch && matkulMatch && deadlineMatch;
  });

  // Tampilkan tugas yang sudah difilter
  filteredTasks.forEach((task) => {
    // Gunakan index asli untuk memastikan aksi (delete/toggle) berjalan pada data yang benar di localStorage
    const originalIndex = originalTasks.findIndex(
      (t) => t.subject === task.subject && t.name === task.name
    );
    if (originalIndex !== -1) {
      tableBody.appendChild(createTaskRow(task, originalIndex));
    }
  });
}

function resetTaskFilters(){
  const status = document.getElementById('task-status-filter'); if (status) status.value='all';
  const deadline = document.getElementById('task-deadline-filter'); if (deadline) deadline.value='all';
  const matkul = document.getElementById('task-matkul-filter'); if (matkul) matkul.value='all';
  loadTasks();
}

// --- Dashboard preview renderers ---
function renderDashboardTasks(tasks) {
  const tbody = document.getElementById('dashboard-task-list');
  if (!tbody) return;
  tbody.innerHTML = '';
  const sorted = tasks.slice().sort((a,b)=> (a.done === b.done) ? 0 : (a.done ? 1 : -1));
  const show = sorted.slice(0,5);
  show.forEach(t => {
    const tr = document.createElement('tr');
    const dLine = t.duedate || t.deadline || '';
    tr.innerHTML = `<td>${t.subject || ''}</td><td>${t.name || ''}</td><td>${formatDate(dLine)}</td>`;
    tbody.appendChild(tr);
  });
}

function renderDashboardSchedules(schedules) {
  const tbody = document.getElementById('dashboard-schedule-list');
  if (!tbody) return;
  tbody.innerHTML = '';
  const dayOrder = ['senin','selasa','rabu','kamis','jumat','sabtu','minggu'];
  const normalized = schedules.slice().filter(s=>s.day).map(s=>({day:s.day,time:s.time||'',subject:s.subject||''}));
  normalized.sort((a,b)=>{
    const da = dayOrder.indexOf((a.day||'').toLowerCase());
    const db = dayOrder.indexOf((b.day||'').toLowerCase());
    if (da !== db) return da - db;
    return (a.time||'').localeCompare(b.time||'');
  });
  normalized.slice(0,5).forEach(s=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${s.day}</td><td>${s.time}</td><td>${s.subject}</td>`;
    tbody.appendChild(tr);
  });
}
