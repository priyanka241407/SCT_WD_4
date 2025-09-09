// =========================
// To-Do App JavaScript
// =========================

const form = document.getElementById("task-form");
const taskList = document.getElementById("task-list");
const searchInput = document.getElementById("search");
const sortSelect = document.getElementById("sort");
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const importFile = document.getElementById("importFile");
const clearAllBtn = document.getElementById("clearAll");
const totalCount = document.getElementById("totalCount");
const completedCount = document.getElementById("completedCount");
const pendingCount = document.getElementById("pendingCount");
const editingIdInput = document.getElementById("editingId");
const cancelEditBtn = document.getElementById("cancelEdit");
const submitBtn = document.getElementById("submitBtn");
const themeToggle = document.getElementById("themeToggle");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const confettiCanvas = document.getElementById("confetti");
const ctx = confettiCanvas.getContext("2d");

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

// ===============
// Utility Functions
// ===============
function saveTasks() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

function priorityIcon(priority) {
  if (priority === "High") return "🔴";
  if (priority === "Medium") return "🟡";
  return "🟢";
}

function renderTasks() {
  taskList.innerHTML = "";
  let filteredTasks = [...tasks];

  // Search
  const query = searchInput.value.toLowerCase();
  if (query) {
    filteredTasks = filteredTasks.filter(
      t =>
        t.title.toLowerCase().includes(query) ||
        (t.description && t.description.toLowerCase().includes(query))
    );
  }

  // Sort
  if (sortSelect.value === "oldest") {
    filteredTasks.sort((a, b) => a.created - b.created);
  } else if (sortSelect.value === "duedate") {
    filteredTasks.sort((a, b) => new Date(a.due || 0) - new Date(b.due || 0));
  } else {
    filteredTasks.sort((a, b) => b.created - a.created);
  }

  // Render
  filteredTasks.forEach(task => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.completed ? " completed" : "");
    li.innerHTML = `
      <div>
        <div class="task-title">
          <input type="checkbox" ${task.completed ? "checked" : ""} data-id="${task.id}" class="toggleComplete" />
          <span>${task.title}</span>
          <span class="category ${task.category.toLowerCase()}">${task.category}</span>
          <span class="priority">${priorityIcon(task.priority)}</span>
          ${task.pinned 
            ? `<span title="Pinned">📌</span>` 
            : `<button class="pinBtn" data-id="${task.id}">📍</button>`}
        </div>
        ${task.description ? `<div class="task-desc">${task.description}</div>` : ""}
        ${task.due ? `<div class="due ${new Date(task.due) < new Date() && !task.completed ? "overdue" : ""}">
          Due: ${new Date(task.due).toLocaleString()}
        </div>` : ""}
      </div>
      <div class="task-actions">
        <button class="editBtn" data-id="${task.id}">✏</button>
        <button class="deleteBtn" data-id="${task.id}">🗑</button>
      </div>
    `;
    taskList.appendChild(li);
  });

  updateCounters();
  updateProgress();
}

function updateCounters() {
  totalCount.textContent = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  completedCount.textContent = completed;
  pendingCount.textContent = tasks.length - completed;
}

function updateProgress() {
  const completed = tasks.filter(t => t.completed).length;
  const percent = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  progressFill.style.width = percent + "%";
  progressText.textContent = `${percent}% Completed`;

  if (percent === 100 && tasks.length > 0) startConfetti();
}

// ===============
// Task CRUD
// ===============
form.addEventListener("submit", e => {
  e.preventDefault();

  const title = document.getElementById("title").value.trim();
  const date = document.getElementById("date").value;
  const time = document.getElementById("time").value;
  const category = document.getElementById("category").value;
  const priority = document.getElementById("priority").value;
  const description = document.getElementById("description").value;

  if (!title) return;

  const due = date ? (time ? `${date}T${time}` : `${date}T00:00`) : null;

  if (editingIdInput.value) {
    const task = tasks.find(t => t.id == editingIdInput.value);
    task.title = title;
    task.due = due;
    task.category = category;
    task.priority = priority;
    task.description = description;
    editingIdInput.value = "";
    cancelEditBtn.hidden = true;
    submitBtn.textContent = "➕ Add Task";
  } else {
    tasks.push({
      id: Date.now(),
      title,
      due,
      category,
      priority,
      description,
      completed: false,
      created: Date.now(),
      pinned: false
    });
  }

  saveTasks();
  renderTasks();
  form.reset();
});

cancelEditBtn.addEventListener("click", () => {
  editingIdInput.value = "";
  cancelEditBtn.hidden = true;
  submitBtn.textContent = "➕ Add Task";
  form.reset();
});

// Toggle Complete, Edit, Delete, Pin
taskList.addEventListener("click", e => {
  const id = e.target.dataset.id;
  if (!id) return;

  const task = tasks.find(t => t.id == id);
  if (!task) return;

  if (e.target.classList.contains("toggleComplete")) {
    task.completed = !task.completed;
  } else if (e.target.classList.contains("editBtn")) {
    document.getElementById("title").value = task.title;
    if (task.due) {
      const d = new Date(task.due);
      document.getElementById("date").value = d.toISOString().slice(0, 10);
      document.getElementById("time").value = d.toTimeString().slice(0, 5);
    }
    document.getElementById("category").value = task.category;
    document.getElementById("priority").value = task.priority;
    document.getElementById("description").value = task.description || "";
    editingIdInput.value = task.id;
    cancelEditBtn.hidden = false;
    submitBtn.textContent = "💾 Save Task";
  } else if (e.target.classList.contains("deleteBtn")) {
    tasks = tasks.filter(t => t.id != id);
  } else if (e.target.classList.contains("pinBtn")) {
    task.pinned = true;
  }

  saveTasks();
  renderTasks();
});

// Search & Sort
searchInput.addEventListener("input", renderTasks);
sortSelect.addEventListener("change", renderTasks);

// Export / Import
exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(tasks)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "tasks.json";
  a.click();
});

importBtn.addEventListener("click", () => importFile.click());
importFile.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = event => {
    tasks = JSON.parse(event.target.result);
    saveTasks();
    renderTasks();
  };
  reader.readAsText(file);
});

// Clear All
clearAllBtn.addEventListener("click", () => {
  if (confirm("Clear all tasks?")) {
    tasks = [];
    saveTasks();
    renderTasks();
  }
});

// Theme Toggle
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
});

// =================
// Confetti
// =================
let particles = [];
function startConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
  particles = Array.from({ length: 150 }).map(() => ({
    x: Math.random() * confettiCanvas.width,
    y: Math.random() * confettiCanvas.height - confettiCanvas.height,
    r: Math.random() * 6 + 4,
    d: Math.random() * 50 + 50,
    color: `hsl(${Math.random()*360},100%,60%)`,
    tilt: Math.random() * 10 - 10
  }));
  requestAnimationFrame(drawConfetti);
}

function drawConfetti() {
  ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  particles.forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI*2, false);
    ctx.fillStyle = p.color;
    ctx.fill();
    p.y += Math.cos(p.d) + p.r/2;
    p.x += Math.sin(p.d);
    if (p.y > confettiCanvas.height) {
      p.y = -10;
      p.x = Math.random() * confettiCanvas.width;
    }
  });
  requestAnimationFrame(drawConfetti);
}

// Notifications
function checkReminders() {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  tasks.forEach(task => {
    if (task.due && !task.completed) {
      const due = new Date(task.due);
      const now = new Date();
      const diff = due - now;
      if (diff > 0 && diff < 60000) {
        new Notification("⏰ Task Reminder", {
          body: `${task.title} is due at ${due.toLocaleTimeString()}`
        });
      }
    }
  });
}
if ("Notification" in window && Notification.permission !== "granted") {
  Notification.requestPermission();
}
setInterval(checkReminders, 30000);

// Initial Render
renderTasks();
