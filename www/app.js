const STORAGE_KEY = "saving_goal_items_v1";
let items = readStorage();

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data : [];
  } catch (_) {
    return [];
  }
}

function writeStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function escapeText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.getElementById("goalForm").addEventListener("submit", function (event) {
  event.preventDefault();
  const titleInput = document.getElementById("goalTitle");
  const targetInput = document.getElementById("goalTarget");

  const title = titleInput.value.trim();
  const target = Number(targetInput.value);

  if (!title || !Number.isFinite(target) || target <= 0) {
    return;
  }

  items.unshift({
    id: String(Date.now()),
    title,
    target,
    current: 0
  });

  writeStorage();
  renderList();
  titleInput.value = "";
  targetInput.value = "";
});

function addProgress(id) {
  const input = document.getElementById("add-" + id);
  if (!input) return;
  const amount = Number(input.value);
  if (!Number.isFinite(amount) || amount <= 0) return;

  const item = items.find((g) => g.id === id);
  if (!item) return;

  item.current = Number(item.current || 0) + amount;
  input.value = "";
  writeStorage();
  renderList();
}

function removeGoal(id) {
  items = items.filter((g) => g.id !== id);
  writeStorage();
  renderList();
}

function renderList() {
  const container = document.getElementById("goalList");
  if (!items.length) {
    container.innerHTML = '<div class="card empty">ยังไม่มีรายการเป้าหมาย</div>';
    return;
  }

  container.innerHTML = items
    .map((g) => {
      const current = Number(g.current) || 0;
      const target = Math.max(1, Number(g.target) || 1);
      const pct = Math.min(100, Math.max(0, (current / target) * 100));

      return (
        '<div class="card">' +
        '  <div class="goal-row-top">' +
        '    <h3 class="goal-title">' + escapeText(g.title) + "</h3>" +
        '    <button type="button" class="btn danger" onclick="removeGoal(\'' + g.id + "')\">ลบ</button>" +
        "  </div>" +
        '  <p class="goal-progress-text">' + current.toLocaleString() + " / " + target.toLocaleString() + " (" + pct.toFixed(0) + "%)</p>" +
        '  <div class="bar-bg"><div class="bar-fill" style="width:' + pct.toFixed(0) + '%"></div></div>' +
        '  <div class="update-row">' +
        '    <input type="number" id="add-' + g.id + '" min="0.01" step="any" placeholder="เพิ่มยอด" />' +
        '    <button type="button" class="btn primary small" onclick="addProgress(\'' + g.id + "')\">เพิ่ม</button>" +
        "  </div>" +
        "</div>"
      );
    })
    .join("");
}

function exportJson() {
  document.getElementById("jsonBox").value = JSON.stringify(items, null, 2);
}

function importJson() {
  try {
    const parsed = JSON.parse(document.getElementById("jsonBox").value);
    if (!Array.isArray(parsed)) return;
    items = parsed
      .filter((x) => x && typeof x.title === "string" && x.title.trim())
      .map((x, index) => ({
        id: String(x.id || Date.now() + "-" + index),
        title: x.title.trim(),
        target: Math.max(1, Number(x.target) || 1),
        current: Math.max(0, Number(x.current) || 0)
      }));
    writeStorage();
    renderList();
  } catch (_) {
    // Invalid JSON ignored safely
  }
}

renderList();
