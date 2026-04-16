/* ========================================================
   group.js — Group Detail Page
   ======================================================== */

const API = "/api";
const params = new URLSearchParams(window.location.search);
const GROUP_ID = params.get("id");

if (!GROUP_ID) window.location.href = "index.html";

// ── Toast ──────────────────────────────────────────────────────
function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${type === "success" ? "✅" : "❌"}</span>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

function escHtml(str) {
  return String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

// ── Avatar color ──────────────────────────────────────────────
const AVATAR_COLORS = [
  "linear-gradient(135deg,#6c63ff,#9b95ff)",
  "linear-gradient(135deg,#f59e0b,#fbbf24)",
  "linear-gradient(135deg,#22c55e,#4ade80)",
  "linear-gradient(135deg,#ef4444,#f87171)",
  "linear-gradient(135deg,#3b82f6,#60a5fa)",
  "linear-gradient(135deg,#ec4899,#f472b6)",
  "linear-gradient(135deg,#14b8a6,#2dd4bf)",
  "linear-gradient(135deg,#f97316,#fb923c)",
];
function avatarColor(name) {
  let h = 0;
  for (let c of name) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

const EXPENSE_EMOJIS = ["🧾","🍕","🚕","🏨","🛍️","🎬","⛽","🍺","🎮","🍔","☕","✈️","🎸","🏋️","📱"];
function expenseEmoji(title) {
  const lower = title.toLowerCase();
  if (lower.match(/food|eat|dinner|lunch|breakfast|pizza|burger|restaurant/)) return "🍕";
  if (lower.match(/taxi|uber|lyft|cab|ride/)) return "🚕";
  if (lower.match(/hotel|stay|accommodation|airbnb/)) return "🏨";
  if (lower.match(/flight|air|plane|travel/)) return "✈️";
  if (lower.match(/grocery|shop|market|store/)) return "🛍️";
  if (lower.match(/movie|film|cinema|netflix/)) return "🎬";
  if (lower.match(/gas|fuel|petrol/)) return "⛽";
  if (lower.match(/coffee|cafe|tea/)) return "☕";
  if (lower.match(/beer|drink|bar|alcohol/)) return "🍺";
  if (lower.match(/game|gaming|play/)) return "🎮";
  if (lower.match(/phone|mobile|internet|bill/)) return "📱";
  let h = 0;
  for (let c of title) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff;
  return EXPENSE_EMOJIS[Math.abs(h) % EXPENSE_EMOJIS.length];
}

// ── State ─────────────────────────────────────────────────────
let group = null;
let expenses = [];
let balances = [];

// ── Load all data ─────────────────────────────────────────────
async function loadAll() {
  await Promise.all([loadGroup(), loadExpenses(), loadBalances()]);
}

async function loadGroup() {
  try {
    const res = await fetch(`${API}/groups/${GROUP_ID}`);
    if (!res.ok) throw new Error();
    group = await res.json();
    renderGroup();
  } catch {
    showToast("Could not load group.", "error");
    setTimeout(() => window.location.href = "index.html", 2000);
  }
}

function renderGroup() {
  document.title = `${group.name} — ExpenseSplit`;

  document.getElementById("bannerSkeleton").style.display = "none";
  document.getElementById("groupBanner").style.display = "flex";
  document.getElementById("statsBar").style.display = "flex";
  document.getElementById("membersPanel").style.display = "block";

  document.getElementById("bannerName").textContent = group.name;
  document.getElementById("bannerMeta").textContent =
    `${group.members.length} member${group.members.length !== 1 ? "s" : ""} · Created ${new Date(group.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

  // Members list
  const ml = document.getElementById("memberList");
  ml.innerHTML = group.members.map(m => `
    <div class="member-item">
      <div class="member-avatar" style="background:${avatarColor(m)}">${m.charAt(0).toUpperCase()}</div>
      <span class="member-name">${escHtml(m)}</span>
    </div>
  `).join("");

  // Populate paid-by select
  const sel = document.getElementById("expensePaidBy");
  sel.innerHTML = '<option value="">— Select member —</option>' +
    group.members.map(m => `<option value="${escHtml(m)}">${escHtml(m)}</option>`).join("");
}

async function loadExpenses() {
  try {
    const res = await fetch(`${API}/expenses/${GROUP_ID}`);
    if (!res.ok) throw new Error();
    expenses = await res.json();
    renderExpenses();
  } catch {
    document.getElementById("expensesSkeleton").style.display = "none";
    showToast("Could not load expenses.", "error");
  }
}

function renderExpenses() {
  const skeleton = document.getElementById("expensesSkeleton");
  const list = document.getElementById("expensesList");
  const empty = document.getElementById("expensesEmpty");

  skeleton.style.display = "none";
  updateStats();

  if (expenses.length === 0) {
    list.style.display = "none";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  list.style.display = "block";

  list.innerHTML = expenses.map(exp => {
    const emoji = expenseEmoji(exp.title);
    const date = exp.date
      ? new Date(exp.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
      : "";
    const share = (exp.amount / (exp.split_among?.length || 1)).toFixed(2);
    const settledClass = exp.settled ? "settled" : "";
    const settledBadge = exp.settled ? `<span class="settled-badge">✓ Settled</span>` : "";
    const settleBtn = !exp.settled
      ? `<button class="btn btn-success btn-sm" onclick="settleExpense('${exp._id}')" title="Mark as settled">✓ Settle</button>`
      : "";
    return `
      <div class="expense-item ${settledClass}" id="exp-${exp._id}">
        <div class="expense-emoji">${emoji}</div>
        <div class="expense-info">
          <div class="expense-title">${escHtml(exp.title)}</div>
          <div class="expense-meta">Paid by <strong>${escHtml(exp.paid_by)}</strong> · ₹${share}/person${date ? " · " + date : ""}</div>
        </div>
        ${settledBadge}
        <div class="expense-amount">₹${Number(exp.amount).toFixed(2)}</div>
        <div class="expense-actions">
          ${settleBtn}
          <button class="btn btn-danger btn-icon btn-sm" onclick="deleteExpense('${exp._id}')" title="Delete expense">🗑</button>
        </div>
      </div>
    `;
  }).join("");
}

function updateStats() {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const settled = expenses.filter(e => e.settled).length;
  document.getElementById("statTotal").textContent = `₹${total.toFixed(2)}`;
  document.getElementById("statCount").textContent = expenses.length;
  document.getElementById("statSettled").textContent = settled;
}

async function loadBalances() {
  try {
    const res = await fetch(`${API}/balances/${GROUP_ID}`);
    if (!res.ok) throw new Error();
    balances = await res.json();
    renderBalances();
    document.getElementById("balancesPanel").style.display = "block";
  } catch {
    // balances panel stays hidden on error
  }
}

function renderBalances() {
  const list = document.getElementById("balancesList");

  if (balances.length === 0) {
    list.innerHTML = `
      <div class="all-settled">
        🎉 All settled up!
      </div>
    `;
    return;
  }

  list.innerHTML = balances.map(b => `
    <div class="balance-item owes">
      <div class="balance-arrow">→</div>
      <div class="balance-text">
        <span class="balance-names">${escHtml(b.from)}</span>
        <span style="color:var(--text-muted)"> owes </span>
        <span class="balance-names">${escHtml(b.to)}</span>
      </div>
      <span class="balance-amount">₹${Number(b.amount).toFixed(2)}</span>
    </div>
  `).join("");
}

// ── Settle expense ────────────────────────────────────────────
async function settleExpense(id) {
  const btn = document.querySelector(`#exp-${id} .btn-success`);
  if (btn) { btn.disabled = true; btn.textContent = "…"; }

  try {
    const res = await fetch(`${API}/expenses/${id}`, { method: "PUT" });
    if (!res.ok) throw new Error();
    showToast("Expense settled!", "success");
    await Promise.all([loadExpenses(), loadBalances()]);
  } catch {
    showToast("Failed to settle expense.", "error");
    if (btn) { btn.disabled = false; btn.textContent = "✓ Settle"; }
  }
}

// ── Delete expense ────────────────────────────────────────────
async function deleteExpense(id) {
  if (!confirm("Delete this expense?")) return;
  try {
    const res = await fetch(`${API}/expenses/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error();
    showToast("Expense deleted.", "success");
    await Promise.all([loadExpenses(), loadBalances()]);
  } catch {
    showToast("Failed to delete expense.", "error");
  }
}

// ── Delete group ──────────────────────────────────────────────
document.getElementById("deleteGroupBtn").addEventListener("click", async () => {
  if (!confirm(`Delete group "${group?.name}"? This will not remove expenses automatically.`)) return;
  try {
    const res = await fetch(`${API}/groups/${GROUP_ID}`, { method: "DELETE" });
    if (!res.ok) throw new Error();
    showToast("Group deleted.", "success");
    setTimeout(() => window.location.href = "index.html", 1000);
  } catch {
    showToast("Failed to delete group.", "error");
  }
});

// ── Add Expense Modal ─────────────────────────────────────────
const expenseModal = document.getElementById("addExpenseModal");

function openExpenseModal() {
  expenseModal.classList.add("active");
  document.getElementById("expenseTitle").focus();
}

function closeExpenseModal() {
  expenseModal.classList.remove("active");
  document.getElementById("addExpenseForm").reset();
}

document.getElementById("addExpenseBtn").addEventListener("click", openExpenseModal);
document.getElementById("closeExpenseModal").addEventListener("click", closeExpenseModal);
document.getElementById("cancelExpenseModal").addEventListener("click", closeExpenseModal);
expenseModal.addEventListener("click", e => { if (e.target === expenseModal) closeExpenseModal(); });

document.getElementById("addExpenseForm").addEventListener("submit", async e => {
  e.preventDefault();
  const title = document.getElementById("expenseTitle").value.trim();
  const amount = parseFloat(document.getElementById("expenseAmount").value);
  const paid_by = document.getElementById("expensePaidBy").value;

  if (!title) { showToast("Please enter a title.", "error"); return; }
  if (!amount || amount <= 0) { showToast("Enter a valid amount.", "error"); return; }
  if (!paid_by) { showToast("Select who paid.", "error"); return; }

  const btn = document.getElementById("submitExpenseBtn");
  btn.disabled = true;
  btn.textContent = "Adding…";

  try {
    const res = await fetch(`${API}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, amount, paid_by, group_id: GROUP_ID }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to add expense");

    showToast(`Expense "${title}" added!`, "success");
    closeExpenseModal();
    await Promise.all([loadExpenses(), loadBalances()]);
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Add Expense";
  }
});

// ── Init ──────────────────────────────────────────────────────
loadAll();
