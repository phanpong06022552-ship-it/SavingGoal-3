const STORAGE_KEY = "saving_planner_goals_v1";
let goals = loadGoals();

function loadGoals() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to load goals:", err);
    return [];
  }
}

function saveGoals() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
}

function formatMoney(num) {
  const n = Number(num) || 0;
  return n.toLocaleString("th-TH", { maximumFractionDigits: 2 }) + " ฿";
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.getElementById("goalForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const name = document.getElementById("goalName").value.trim();
  const target = parseFloat(document.getElementById("goalTarget").value);
  const days = parseInt(document.getElementById("goalDays").value, 10);
  const initialRaw = parseFloat(document.getElementById("goalInitial").value);
  const initial = Number.isFinite(initialRaw) && initialRaw >= 0 ? initialRaw : 0;

  if (!name || !Number.isFinite(target) || target <= 0 || !Number.isFinite(days) || days <= 0) {
    alert("กรุณากรอกชื่อเป้าหมาย ยอดเป้าหมาย และจำนวนวันให้ถูกต้อง");
    return;
  }

  goals.unshift({
    id: String(Date.now()) + "-" + Math.random().toString(36).slice(2, 6),
    name,
    target,
    saved: initial,
    days,
    createdAt: new Date().toISOString()
  });

  saveGoals();
  renderAll();
  e.target.reset();
});

function adjustAmount(id, deltaSign) {
  const input = document.getElementById("amt-" + id);
  if (!input) return;
  const amount = parseFloat(input.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    alert("กรุณาใส่จำนวนเงินมากกว่า 0");
    return;
  }

  const goal = goals.find((g) => g.id === id);
  if (!goal) return;

  const nextSaved = goal.saved + deltaSign * amount;
  if (nextSaved < 0) {
    alert("ยอดออมคงเหลือไม่พอให้ถอนออกตามจำนวนที่ระบุ");
    return;
  }

  goal.saved = nextSaved;
  input.value = "";
  saveGoals();
  renderAll();
}

function deleteGoal(id) {
  const goal = goals.find((g) => g.id === id);
  if (!goal) return;
  if (!confirm('ลบเป้าหมาย "' + goal.name + '" ใช่หรือไม่?')) return;

  goals = goals.filter((g) => g.id !== id);
  saveGoals();
  renderAll();
}

function renderSummary() {
  const totalSaved = goals.reduce((sum, g) => sum + (Number(g.saved) || 0), 0);
  const totalTarget = goals.reduce((sum, g) => sum + (Number(g.target) || 0), 0);
  const pct = totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0;

  document.getElementById("goalCountBadge").textContent = goals.length + " เป้า";
  document.getElementById("totalSaved").textContent = formatMoney(totalSaved);
  document.getElementById("totalTarget").textContent = formatMoney(totalTarget);
  document.getElementById("totalPercent").textContent = pct.toFixed(1) + "%";
}

function renderGoals() {
  const container = document.getElementById("goalsContainer");
  if (goals.length === 0) {
    container.innerHTML = '<div class="card empty-state">ยังไม่มีเป้าหมายการออม เริ่มสร้างเป้าหมายแรกด้านบนได้เลย</div>';
    return;
  }

  container.innerHTML = goals
    .map((g) => {
      const saved = Number(g.saved) || 0;
      const target = Number(g.target) || 1;
      const days = Math.max(1, parseInt(g.days, 10) || 1);
      const pct = Math.min(100, Math.max(0, (saved / target) * 100));
      const remaining = Math.max(0, target - saved);
      const perDay = remaining / days;

      return (
        '<div class="goal-card">' +
        '  <div class="goal-top">' +
        '    <h3 class="goal-title">' + escapeHtml(g.name) + "</h3>" +
        '    <button type="button" class="btn btn-sm btn-danger" onclick="deleteGoal(\'' + g.id + "')\">ลบ</button>" +
        "  </div>" +
        '  <div class="goal-meta">' +
        "    ออมแล้ว <strong>" + formatMoney(saved) + "</strong> จาก " + formatMoney(target) + " (" + pct.toFixed(1) + "%)<br>" +
        "    คงเหลือ " + formatMoney(remaining) + " | เป้าหมาย " + days + " วัน (เฉลี่ยวันละ <strong>" + formatMoney(perDay) + "</strong>)" +
        "  </div>" +
        '  <div class="progress-track"><div class="progress-bar" style="width:' + pct.toFixed(1) + '%"></div></div>' +
        '  <div class="adjust-row">' +
        '    <input type="number" id="amt-' + g.id + '" min="0.01" step="any" placeholder="จำนวนเงิน (บาท)" />' +
        '    <button type="button" class="btn btn-sm btn-primary" onclick="adjustAmount(\'' + g.id + "', 1)\">+ ออม</button>" +
        '    <button type="button" class="btn btn-sm btn-secondary" onclick="adjustAmount(\'' + g.id + "', -1)\">- ถอน</button>" +
        "  </div>" +
        "</div>"
      );
    })
    .join("");
}

function renderAll() {
  renderSummary();
  renderGoals();
}

function exportBackup() {
  const payload = JSON.stringify(
    {
      app: "SavingPlanner",
      exportedAt: new Date().toISOString(),
      goals
    },
    null,
    2
  );
  document.getElementById("backupBox").value = payload;

  try {
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "saving-planner-backup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (e) {
    // Fallback on WebView where direct download may be restricted; text is already placed in backupBox
  }
}

function triggerImport() {
  document.getElementById("importFileInput").click();
}

function importBackup(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    applyImportedJson(String(e.target.result || ""));
  };
  reader.readAsText(file);
  event.target.value = "";
}

function importFromTextarea() {
  const text = document.getElementById("backupBox").value;
  applyImportedJson(text);
}

function applyImportedJson(rawText) {
  try {
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.goals) ? parsed.goals : null;
    if (!list) {
      alert("รูปแบบ JSON ไม่ถูกต้อง ต้องเป็น array ของเป้าหมายหรือออบเจกต์ที่มีฟิลด์ goals");
      return;
    }

    goals = list
      .filter((item) => item && typeof item.name === "string" && item.name.trim().length > 0)
      .map((item, idx) => ({
        id: String(item.id || Date.now() + "-" + idx),
        name: item.name.trim(),
        target: Math.max(1, Number(item.target) || 1),
        saved: Math.max(0, Number(item.saved) || 0),
        days: Math.max(1, parseInt(item.days, 10) || 1),
        createdAt: item.createdAt || new Date().toISOString()
      }));

    saveGoals();
    renderAll();
    alert("นำเข้าข้อมูลเรียบร้อย (" + goals.length + " เป้าหมาย)");
  } catch (err) {
    alert("ไม่สามารถอ่านไฟล์ JSON ได้: " + err.message);
  }
}

document.addEventListener("deviceready", renderAll, false);
renderAll();
