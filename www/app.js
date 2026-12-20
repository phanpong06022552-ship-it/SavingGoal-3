const STORAGE_KEY = "goal_tracker_data_v1";
let records = loadRecords();

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.getElementById("goalForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const titleEl = document.getElementById("titleInput");
  const targetEl = document.getElementById("targetInput");

  const title = titleEl.value.trim();
  const target = Number(targetEl.value);

  if (!title || !Number.isFinite(target) || target <= 0) return;

  records.unshift({
    id: String(Date.now()),
    title,
    target,
    done: 0
  });

  saveRecords();
  renderRecords();
  titleEl.value = "";
  targetEl.value = "";
});

function incrementProgress(id) {
  const input = document.getElementById("inc-" + id);
  if (!input) return;
  const delta = Number(input.value);
  if (!Number.isFinite(delta) || delta <= 0) return;

  const item = records.find((r) => r.id === id);
  if (!item) return;

  item.done = Number(item.done || 0) + delta;
  input.value = "";
  saveRecords();
  renderRecords();
}

function removeItem(id) {
  records = records.filter((r) => r.id !== id);
  saveRecords();
  renderRecords();
}

function renderRecords() {
  const area = document.getElementById("listArea");
  if (!records.length) {
    area.innerHTML = '<div class="card empty">ยังไม่มีเป้าหมาย</div>';
    return;
  }

  area.innerHTML = records
    .map((r) => {
      const done = Number(r.done) || 0;
      const target = Math.max(1, Number(r.target) || 1);
      const pct = Math.min(100, Math.max(0, (done / target) * 100));

      return (
        '<div class="card">' +
        '  <div class="item-top">' +
        '    <h3 class="item-title">' + escapeHtml(r.title) + "</h3>" +
        '    <button type="button" class="btn danger" onclick="removeItem(\'' + r.id + "')\">ลบ</button>" +
        "  </div>" +
        '  <p class="item-status">' + done + " / " + target + " (" + pct.toFixed(0) + "%)</p>" +
        '  <div class="progress-track"><div class="progress-fill" style="width:' + pct.toFixed(0) + '%"></div></div>' +
        '  <div class="row">' +
        '    <input type="number" id="inc-' + r.id + '" min="0.01" step="any" placeholder="เพิ่มความคืบหน้า" />' +
        '    <button type="button" class="btn primary small" onclick="incrementProgress(\'' + r.id + "')\">เพิ่ม</button>" +
        "  </div>" +
        "</div>"
      );
    })
    .join("");
}

function exportData() {
  document.getElementById("jsonArea").value = JSON.stringify(records, null, 2);
}

function importData() {
  try {
    const parsed = JSON.parse(document.getElementById("jsonArea").value);
    if (!Array.isArray(parsed)) return;
    records = parsed
      .filter((x) => x && typeof x.title === "string" && x.title.trim())
      .map((x, idx) => ({
        id: String(x.id || Date.now() + "-" + idx),
        title: x.title.trim(),
        target: Math.max(1, Number(x.target) || 1),
        done: Math.max(0, Number(x.done) || 0)
      }));
    saveRecords();
    renderRecords();
  } catch (_) {
    // Ignore malformed JSON
  }
}

renderRecords();
