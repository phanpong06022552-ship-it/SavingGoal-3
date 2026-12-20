const STORE_KEY = "progress_tracker_goals_v1";
let goalItems = loadSavedGoals();

function loadSavedGoals() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function persistGoals() {
  localStorage.setItem(STORE_KEY, JSON.stringify(goalItems));
}

function sanitizeText(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.getElementById("createForm").addEventListener("submit", function (event) {
  event.preventDefault();
  const titleEl = document.getElementById("titleField");
  const totalEl = document.getElementById("totalField");

  const title = titleEl.value.trim();
  const total = Number(totalEl.value);

  if (!title || !Number.isFinite(total) || total <= 0) return;

  goalItems.unshift({
    id: String(Date.now()),
    title,
    total,
    completed: 0
  });

  persistGoals();
  drawGoals();
  titleEl.value = "";
  totalEl.value = "";
});

function addStep(id) {
  const input = document.getElementById("step-" + id);
  if (!input) return;
  const amount = Number(input.value);
  if (!Number.isFinite(amount) || amount <= 0) return;

  const targetGoal = goalItems.find((g) => g.id === id);
  if (!targetGoal) return;

  targetGoal.completed = Number(targetGoal.completed || 0) + amount;
  input.value = "";
  persistGoals();
  drawGoals();
}

function deleteItem(id) {
  goalItems = goalItems.filter((g) => g.id !== id);
  persistGoals();
  drawGoals();
}

function drawGoals() {
  const container = document.getElementById("itemsContainer");
  if (!goalItems.length) {
    container.innerHTML = '<div class="panel empty-msg">ยังไม่มีเป้าหมายในรายการ</div>';
    return;
  }

  container.innerHTML = goalItems
    .map((g) => {
      const completed = Number(g.completed) || 0;
      const total = Math.max(1, Number(g.total) || 1);
      const percent = Math.min(100, Math.max(0, (completed / total) * 100));

      return (
        '<div class="panel">' +
        '  <div class="card-head">' +
        '    <h3 class="card-title">' + sanitizeText(g.title) + "</h3>" +
        '    <button type="button" class="btn del-btn" onclick="deleteItem(\'' + g.id + "')\">ลบ</button>" +
        "  </div>" +
        '  <p class="card-meta">' + completed + " / " + total + " (" + percent.toFixed(0) + "%)</p>" +
        '  <div class="meter"><div class="meter-fill" style="width:' + percent.toFixed(0) + '%"></div></div>' +
        '  <div class="step-row">' +
        '    <input type="number" id="step-' + g.id + '" min="0.01" step="any" placeholder="เพิ่มความคืบหน้า" />' +
        '    <button type="button" class="btn main-btn mini-btn" onclick="addStep(\'' + g.id + "')\">เพิ่ม</button>" +
        "  </div>" +
        "</div>"
      );
    })
    .join("");
}

function exportJsonData() {
  document.getElementById("jsonInput").value = JSON.stringify(goalItems, null, 2);
}

function importJsonData() {
  try {
    const parsed = JSON.parse(document.getElementById("jsonInput").value);
    if (!Array.isArray(parsed)) return;
    goalItems = parsed
      .filter((x) => x && typeof x.title === "string" && x.title.trim())
      .map((x, idx) => ({
        id: String(x.id || Date.now() + "-" + idx),
        title: x.title.trim(),
        total: Math.max(1, Number(x.total) || 1),
        completed: Math.max(0, Number(x.completed) || 0)
      }));
    persistGoals();
    drawGoals();
  } catch (_) {
    // Ignore invalid JSON
  }
}

drawGoals();
