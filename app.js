// Task Manager Extended – Supabase REST API with plain fetch (no libraries)
// Tables: categories (id, name) and tasks (id, title, description, completed, category_id)
// tasks.category_id is a FOREIGN KEY to categories.id  ->  one category has many tasks.

let BASE_URL = "";   // https://PROJECT_ID.supabase.co/rest/v1
let API_KEY = "";    // public publishable key (safe to publish)
let categories = []; // categories loaded from the database
let editingId = null;

const $ = (id) => document.getElementById(id);
const statusMsg = $("status-message");

function showStatus(text, isError = false) {
  statusMsg.textContent = text;
  statusMsg.className = isError ? "error" : "success";
}

// ---------- One helper for every REST request ----------
// path example: "/tasks?select=*,categories(name)"
async function api(method, path, body = null) {
  const options = {
    method,
    headers: {
      "apikey": API_KEY,
      "Content-Type": "application/json",
      "Prefer": "return=representation"   // ask Supabase to return the changed rows
    }
  };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(BASE_URL + path, options);
  if (!response.ok) {
    let detail = response.statusText;
    try { detail = (await response.json()).message || detail; } catch (e) { /* no JSON body */ }
    throw new Error(`${method} ${path} failed (${response.status}): ${detail}`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// ---------- Categories ----------

async function loadCategories() {
  categories = await api("GET", "/categories?select=*&order=id.asc");
  renderCategories();
}

async function addCategory(name) {
  await api("POST", "/categories", { name });
  showStatus(`Category "${name}" added.`);
}

function categoryOptions(selectedId) {
  return categories
    .map(c => `<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>${escapeHtml(c.name)}</option>`)
    .join("");
}

function renderCategories() {
  // list
  $("category-list").innerHTML = categories.length
    ? categories.map(c => `<li><span class="badge">${escapeHtml(c.name)}</span> <small>id ${c.id}</small></li>`).join("")
    : "<li>No categories yet.</li>";

  // category dropdown in the task form (keep the current choice)
  const formSelect = $("task-category");
  const keep = Number(formSelect.value) || (categories[0] && categories[0].id);
  formSelect.innerHTML = categoryOptions(keep);

  // category filter (keep the current filter)
  const filter = $("filter-category");
  const current = filter.value;
  filter.innerHTML = '<option value="">All categories</option>' + categoryOptions(Number(current));
  filter.value = current;
}

// ---------- Tasks ----------

// Builds the GET request from the two filters, e.g.
// /tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false
function buildTaskQuery() {
  let path = "/tasks?select=*,categories(name)&order=id.asc";
  const categoryId = $("filter-category").value;
  const completed = $("filter-status").value;
  if (categoryId) path += `&category_id=eq.${categoryId}`;
  if (completed) path += `&completed=eq.${completed}`;
  return path;
}

async function loadTasks() {
  const path = buildTaskQuery();
  $("current-request").textContent = "GET " + path;
  try {
    const tasks = await api("GET", path);
    renderTasks(tasks);
  } catch (err) {
    showStatus("Could not load tasks. " + err.message, true);
  }
}

async function addTask(title, description, category_id) {
  await api("POST", "/tasks", { title, description, completed: false, category_id });
  showStatus("Task added.");
}

async function updateTask(id, fields) {
  await api("PATCH", `/tasks?id=eq.${id}`, fields);
}

async function deleteTask(id) {
  await api("DELETE", `/tasks?id=eq.${id}`);
  showStatus("Task deleted.");
}

function renderTasks(tasks) {
  const list = $("task-list");
  list.innerHTML = "";
  if (tasks.length === 0) {
    list.innerHTML = '<p class="empty">No tasks match this filter.</p>';
    return;
  }
  for (const task of tasks) {
    const item = document.createElement("div");
    item.className = "task-item" + (task.completed ? " done" : "");
    item.dataset.id = task.id;

    // categories(name) comes back as an object: { "name": "University" }
    const categoryName = task.categories ? task.categories.name : "No category";

    item.innerHTML = `
      <div class="task-head">
        <h3 class="task-title"></h3>
        <span class="badge task-category"></span>
      </div>
      <p class="task-description"></p>
      <span class="task-status">${task.completed ? "Completed" : "Not completed"}</span>
      <div class="actions">
        <button class="toggle-task">${task.completed ? "Mark incomplete" : "Mark complete"}</button>
        <button class="edit-task">Edit</button>
        <button class="delete-task">Delete</button>
        <label class="change-category">Category
          <select>${categoryOptions(task.category_id)}</select>
        </label>
      </div>`;
    // textContent for user text (prevents HTML injection)
    item.querySelector(".task-title").textContent = task.title;
    item.querySelector(".task-description").textContent = task.description || "";
    item.querySelector(".task-category").textContent = categoryName;

    item.querySelector(".toggle-task").onclick = () =>
      run(() => updateTask(task.id, { completed: !task.completed }), "Task status updated.");

    item.querySelector(".edit-task").onclick = () => startEdit(task);

    item.querySelector(".delete-task").onclick = () =>
      run(async () => { await deleteTask(task.id); if (editingId === task.id) resetForm(); }, "Task deleted.");

    item.querySelector(".change-category select").onchange = (e) =>
      run(() => updateTask(task.id, { category_id: Number(e.target.value) }), "Category changed.");

    list.appendChild(item);
  }
}

// runs an action, shows a message, then reloads the list
async function run(action, message) {
  try {
    await action();
    showStatus(message);
    await loadTasks();
  } catch (err) {
    showStatus(err.message, true);
  }
}

// ---------- Task form (create + edit) ----------

function startEdit(task) {
  editingId = task.id;
  $("task-title").value = task.title;
  $("task-description").value = task.description || "";
  $("task-category").value = task.category_id;
  $("form-title").textContent = "Edit Task";
  $("task-submit").textContent = "Save Changes";
  $("task-cancel").hidden = false;
  $("task-title").focus();
}

function resetForm() {
  editingId = null;
  $("task-form").reset();
  if (categories[0]) $("task-category").value = categories[0].id;
  $("form-title").textContent = "Add Task";
  $("task-submit").textContent = "Add Task";
  $("task-cancel").hidden = true;
}

$("task-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = $("task-title").value.trim();
  const description = $("task-description").value.trim();
  const category_id = Number($("task-category").value);
  if (!title) return showStatus("Title is required.", true);
  if (!category_id) return showStatus("Please create a category first.", true);
  try {
    if (editingId !== null) {
      await updateTask(editingId, { title, description, category_id });
      showStatus("Task updated.");
    } else {
      await addTask(title, description, category_id);
    }
    resetForm();
    await loadTasks();
  } catch (err) {
    showStatus(err.message, true);
  }
});

$("task-cancel").addEventListener("click", resetForm);

$("category-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("category-name").value.trim();
  if (!name) return showStatus("Category name is required.", true);
  try {
    await addCategory(name);
    $("category-form").reset();
    await loadCategories();
  } catch (err) {
    showStatus(err.message, true);
  }
});

$("filter-category").addEventListener("change", loadTasks);
$("filter-status").addEventListener("change", loadTasks);

// ---------- REST API demo: the 6 required requests ----------
// IDs come from real records (first category / first task in the database).

async function firstIds() {
  const cats = await api("GET", "/categories?select=id&order=id.asc");
  const tasks = await api("GET", "/tasks?select=id,category_id&order=id.asc&limit=1");
  return { cats, task: tasks[0] };
}

const demoRequests = [
  { label: "GET all categories", run: async () => ["GET", "/categories?select=*"] },
  { label: "POST a category", run: async () =>
      ["POST", "/categories", { name: "Demo " + new Date().toLocaleTimeString() }] },
  { label: "GET tasks with category names", run: async () => ["GET", "/tasks?select=*,categories(name)"] },
  { label: "GET tasks of one category", run: async () => {
      const { cats } = await firstIds();
      if (!cats.length) throw new Error("No categories in the database.");
      return ["GET", `/tasks?category_id=eq.${cats[0].id}`];
    } },
  { label: "GET incomplete tasks", run: async () => ["GET", "/tasks?completed=eq.false"] },
  { label: "PATCH a task's category", run: async () => {
      const { cats, task } = await firstIds();
      if (!task || cats.length < 2) throw new Error("Need at least 1 task and 2 categories.");
      // move the task to the next category, so the change is visible
      const i = cats.findIndex(c => c.id === task.category_id);
      const next = cats[(i + 1) % cats.length].id;
      return ["PATCH", `/tasks?id=eq.${task.id}`, { category_id: next }];
    } }
];

function setupDemo() {
  const box = $("api-demo");
  demoRequests.forEach((req) => {
    const btn = document.createElement("button");
    btn.textContent = req.label;
    btn.onclick = async () => {
      const out = $("api-output");
      try {
        const [method, path, body] = await req.run();
        const data = await api(method, path, body);
        out.textContent = `${method} ${path}` + (body ? `\nBody: ${JSON.stringify(body)}` : "") +
          `\n\nResponse:\n${JSON.stringify(data, null, 2)}`;
        if (method !== "GET") { await loadCategories(); await loadTasks(); }
      } catch (err) {
        out.textContent = err.message;
      }
    };
    box.appendChild(btn);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

// ---------- Start ----------

async function init() {
  setupDemo();
  try {
    const res = await fetch("config.json");
    if (!res.ok) throw new Error("config.json not found");
    const config = await res.json();
    BASE_URL = `${config.supabaseUrl.replace(/\/$/, "")}/rest/v1`;
    API_KEY = config.supabasePublishableKey;
    await loadCategories();
    await loadTasks();
  } catch (err) {
    showStatus("Configuration error: " + err.message, true);
  }
}

init();
