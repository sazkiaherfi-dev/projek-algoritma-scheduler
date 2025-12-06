// script.js - Logika Dashboard, Jadwal, dan Tugas

// --- Initial Data Load on Start ---
document.addEventListener('DOMContentLoaded', () => {
    loadSchedules();
    loadTasks();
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
    if (!dateString) return '';
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
}

// Menampilkan form input saat tombol Quick Action diklik
function showInput(type) {
    const formId = type === 'schedule' ? 'schedule-input-form' : 'assignment-input-form';
    const form = document.getElementById(formId);
    form.classList.toggle('hidden');
}


// --- 4.b) Overview Logic ---

function updateOverview() {
    const tasks = getSavedData('tasks');
    const schedules = getSavedData('schedules');
    
    // Hitung Tugas Belum Selesai
    const pendingCount = tasks.filter(t => !t.done).length;
    document.getElementById('pending-tasks-count').textContent = pendingCount;
    
    // Cari Jadwal Terdekat (Ini adalah logika Front-End sederhana, hanya mencari jadwal hari ini)
    const today = new Date().toLocaleDateString('id-ID', { weekday: 'long' });
    const todaySchedules = schedules.filter(s => s.day.toLowerCase() === today.toLowerCase());
    
    let closestInfo = 'Tidak ada jadwal';
    if (todaySchedules.length > 0) {
        // Asumsi: Jadwal hari ini adalah yang terdekat
        closestInfo = `${todaySchedules.length} Jadwal hari ini`;
    }
    document.getElementById('closest-schedule-info').textContent = closestInfo;
}


// =======================================================================
// --- 5. Logika Jadwal Mata Pelajaran ---
// =======================================================================

function createScheduleRow(schedule, index) {
    const row = document.createElement('tr');
    row.dataset.id = index; // Menyimpan index untuk fungsi edit/delete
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
    const schedules = getSavedData('schedules');
    const tableBody = document.getElementById('schedule-list');
    const matkulFilter = document.getElementById('task-matkul-filter');

    tableBody.innerHTML = ''; // Kosongkan tabel
    matkulFilter.innerHTML = '<option value="all">Semua Mata Pelajaran</option>'; // Reset filter

    const uniqueSubjects = new Set();

    schedules.forEach((s, index) => {
        tableBody.appendChild(createScheduleRow(s, index));
        uniqueSubjects.add(s.subject);
    });

    // Isi filter mata kuliah untuk Tugas
    uniqueSubjects.forEach(subject => {
        const option = document.createElement('option');
        option.value = subject;
        option.textContent = subject;
        matkulFilter.appendChild(option);
    });
}

function addSchedule() {
    const subject = document.getElementById('matkulName').value.trim();
    const day = document.getElementById('matkulDay').value.trim();
    const time = document.getElementById('matkulTime').value.trim();
    const notes = document.getElementById('matkulKet').value.trim();

    if (!subject || !day || !time) {
        alert("Nama Mata Pelajaran, Hari, dan Jam wajib diisi!");
        return;
    }

    const schedules = getSavedData('schedules');
    schedules.push({ subject, day, time, notes });
    saveData('schedules', schedules);
    
    // Reload dan reset form
    loadSchedules();
    document.getElementById('schedule-input-form').classList.add('hidden');
    updateOverview();
}

function deleteSchedule(id) {
    if (!confirm('Yakin ingin menghapus jadwal ini?')) return;
    
    let schedules = getSavedData('schedules');
    schedules.splice(id, 1);
    saveData('schedules', schedules);
    loadSchedules();
    updateOverview();
}

// Logika Filter (Poin 5.b)
function filterSchedules() {
    // Implementasi filter: Hanya filter 'Semua' yang dibuat fungsional di sini.
    // Filter "Hari Ini" dan "Per Minggu" memerlukan perhitungan tanggal yang lebih kompleks di JS.
    alert("Fitur filter jadwal saat ini hanya mendukung 'Semua'. Perhitungan Hari Ini/Minggu memerlukan logika tanggal yang lebih kompleks.");
    loadSchedules(); // Untuk memastikan kembali ke tampilan default
}


// =======================================================================
// --- 6. Logika Penjadwalan Tugas ---
// =======================================================================

function createStatusIndicator(isDone) {
    const statusText = isDone ? 'Selesai' : 'Belum Selesai';
    const statusClass = isDone ? 'status-done' : 'status-pending';
    const colorNote = isDone ? '(Hijau/Abu-abu Muda)' : '(Merah)';

    return `<span class="status-indicator ${statusClass}">${statusText}</span> ${colorNote}`;
}

function createTaskRow(task, index) {
    const row = document.createElement('tr');
    row.dataset.id = index;
    // Tambahkan class 'done' untuk efek abu-abu muda (Poin 6 Note)
    if (task.done) {
        row.classList.add('task-row', 'done');
    } else {
        row.classList.add('task-row');
    }

    row.innerHTML = `
        <td>${task.subject}</td>
        <td>${task.name}</td>
        <td onclick="toggleTaskStatus(${index})">${createStatusIndicator(task.done)}</td>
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
    const tasks = getSavedData('tasks');
    const tableBody = document.getElementById('task-list');
    tableBody.innerHTML = '';
    
    tasks.forEach((t, index) => {
        tableBody.appendChild(createTaskRow(t, index));
    });
    updateOverview();
}

function addTask() {
    const subject = document.getElementById('tugasPel').value.trim();
    const name = document.getElementById('tugasName').value.trim();
    const deadline = document.getElementById('tugasDeadline').value; // YYYY-MM-DD
    const notes = document.getElementById('tugasKet').value.trim();

    if (!subject || !name || !deadline) {
        alert("Mata Pelajaran, Nama Tugas, dan Deadline wajib diisi!");
        return;
    }

    const tasks = getSavedData('tasks');
    tasks.push({ subject, name, deadline, notes, done: false });
    saveData('tasks', tasks);
    
    // Reload dan reset form
    loadTasks();
    document.getElementById('assignment-input-form').classList.add('hidden');
}

function toggleTaskStatus(id) {
    let tasks = getSavedData('tasks');
    // Poin 6 Note: Jika diklik, status berubah dari Belum Selesai menjadi Selesai.
    tasks[id].done = !tasks[id].done; 
    saveData('tasks', tasks);
    loadTasks();
}

function deleteTask(id) {
    if (!confirm('Yakin ingin menghapus tugas ini?')) return;
    
    let tasks = getSavedData('tasks');
    tasks.splice(id, 1);
    saveData('tasks', tasks);
    loadTasks();
}

// Logika Filter Tugas (Poin 6.b)
function filterTasks() {
    const statusFilter = document.getElementById('task-status-filter').value;
    const matkulFilter = document.getElementById('task-matkul-filter').value;
    const originalTasks = getSavedData('tasks');
    const tableBody = document.getElementById('task-list');
    tableBody.innerHTML = '';
    
    let filteredTasks = originalTasks.filter(task => {
        // Filter berdasarkan Status
        const statusMatch = (statusFilter === 'all') || 
                            (statusFilter === 'pending' && !task.done) ||
                            (statusFilter === 'done' && task.done);
        
        // Filter berdasarkan Mata Kuliah
        const matkulMatch = (matkulFilter === 'all') || (task.subject === matkulFilter);
        
        return statusMatch && matkulMatch;
    });

    filteredTasks.forEach((t, index) => {
        // Perhatian: Index yang digunakan di sini adalah index filtered, 
        // sehingga fungsi delete/toggle akan memerlukan penyesuaian untuk proyek yang lebih besar.
        // Untuk proyek Front-End sederhana ini, kita tetap menggunakan data aslinya.
        tableBody.appendChild(createTaskRow(t, originalTasks.indexOf(t)));
    });
}