/* ========================================================
   script.js — Home Page (Groups list + Create Group)
   ======================================================== */

const API = "/api";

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

// ── Emoji for groups ──────────────────────────────────────────
const GROUP_EMOJIS = ["🏖️","🏕️","🍕","🏠","✈️","🎉","🎸","⚽","🍺","🛒","🎮","🎥","🌮","🚗","🏔️"];
function groupEmoji(name) {
  let hash = 0;
  for (let ch of name) hash = (hash * 31 + ch.charCodeAt(0)) & 0xffffffff;
  return GROUP_EMOJIS[Math.abs(hash) % GROUP_EMOJIS.length];
}

// ── Render groups ─────────────────────────────────────────────
function renderGroups(groups) {
  const grid = document.getElementById("groupsGrid");
  const empty = document.getElementById("emptyState");
  const count = document.getElementById("groupCount");

  count.textContent = `${groups.length} group${groups.length !== 1 ? "s" : ""}`;

  if (groups.length === 0) {
    empty.style.display = "block";
    grid.style.display = "none";
    return;
  }

  empty.style.display = "none";
  grid.style.display = "grid";

  grid.innerHTML = groups.map(g => {
    const emoji = groupEmoji(g.name);
    const shownMembers = g.members.slice(0, 4);
    const extra = g.members.length - shownMembers.length;
    const chips = shownMembers.map(m => `<span class="chip">${m}</span>`).join("");
    const extraChip = extra > 0 ? `<span class="chip chip-more">+${extra} more</span>` : "";
    const date = g.created_at
      ? new Date(g.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : "";

    return `
      <div class="card card-hover group-card" onclick="openGroup('${g._id}')" role="button" tabindex="0"
           onkeypress="if(event.key==='Enter') openGroup('${g._id}')">
        <div class="group-card-header">
          <div class="group-icon">${emoji}</div>
        </div>
        <div class="group-name">${escHtml(g.name)}</div>
        <div class="group-meta">${g.members.length} member${g.members.length !== 1 ? "s" : ""}${date ? " · Created " + date : ""}</div>
        <div class="member-chips">${chips}${extraChip}</div>
      </div>
    `;
  }).join("");
}

function openGroup(id) {
  window.location.href = `group.html?id=${id}`;
}

function escHtml(str) {
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

// ── Fetch groups ──────────────────────────────────────────────
async function fetchGroups() {
  try {
    const res = await fetch(`${API}/groups`);
    if (!res.ok) throw new Error("Failed to fetch groups");
    const groups = await res.json();
    document.getElementById("skeletonGrid").style.display = "none";
    renderGroups(groups);
  } catch (err) {
    document.getElementById("skeletonGrid").style.display = "none";
    document.getElementById("emptyState").style.display = "block";
    showToast("Could not load groups. Is the backend running?", "error");
  }
}

// ── Modal logic ───────────────────────────────────────────────
const modal = document.getElementById("createGroupModal");

function openModal() {
  modal.classList.add("active");
  document.getElementById("groupName").focus();
}

function closeModal() {
  modal.classList.remove("active");
  document.getElementById("createGroupForm").reset();
  // Reset members to 2
  const inputs = document.getElementById("memberInputs");
  inputs.innerHTML = `
    <div class="member-input-row">
      <input type="text" class="form-control member-input" placeholder="e.g. Rahul" autocomplete="off" />
      <button type="button" class="btn btn-icon btn-danger remove-member" style="display:none;" aria-label="Remove member">✕</button>
    </div>
    <div class="member-input-row">
      <input type="text" class="form-control member-input" placeholder="e.g. Priya" autocomplete="off" />
      <button type="button" class="btn btn-icon btn-danger remove-member" style="display:none;" aria-label="Remove member">✕</button>
    </div>
  `;
  updateRemoveButtons();
}

document.getElementById("newGroupBtn").addEventListener("click", openModal);
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });

// ── Add member row ────────────────────────────────────────────
document.getElementById("addMemberBtn").addEventListener("click", () => {
  const inputs = document.getElementById("memberInputs");
  const count = inputs.querySelectorAll(".member-input-row").length + 1;
  const row = document.createElement("div");
  row.className = "member-input-row";
  const INDIAN_NAMES = ["Amit","Sneha","Rohan","Anjali","Karan","Divya","Arjun","Neha","Vikram","Pooja"];
  const hint = INDIAN_NAMES[(count - 1) % INDIAN_NAMES.length];
  row.innerHTML = `
    <input type="text" class="form-control member-input" placeholder="e.g. ${hint}" autocomplete="off" />
    <button type="button" class="btn btn-icon btn-danger remove-member" aria-label="Remove member">✕</button>
  `;
  inputs.appendChild(row);
  row.querySelector(".member-input").focus();
  updateRemoveButtons();
});

document.getElementById("memberInputs").addEventListener("click", e => {
  if (e.target.closest(".remove-member")) {
    const rows = document.querySelectorAll(".member-input-row");
    if (rows.length > 2) {
      e.target.closest(".member-input-row").remove();
      updateRemoveButtons();
    }
  }
});

function updateRemoveButtons() {
  const rows = document.querySelectorAll(".member-input-row");
  rows.forEach(row => {
    const btn = row.querySelector(".remove-member");
    if (btn) btn.style.display = rows.length > 2 ? "flex" : "none";
  });
}

// ── Create group ──────────────────────────────────────────────
document.getElementById("createGroupForm").addEventListener("submit", async e => {
  e.preventDefault();
  const name = document.getElementById("groupName").value.trim();
  const members = [...document.querySelectorAll(".member-input")]
    .map(i => i.value.trim())
    .filter(Boolean);

  if (!name) { showToast("Please enter a group name.", "error"); return; }
  if (members.length < 2) { showToast("Add at least 2 members.", "error"); return; }

  // Check for duplicate names
  const unique = new Set(members.map(m => m.toLowerCase()));
  if (unique.size !== members.length) { showToast("Member names must be unique.", "error"); return; }

  const btn = document.getElementById("createGroupBtn");
  btn.disabled = true;
  btn.textContent = "Creating…";

  try {
    const res = await fetch(`${API}/groups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, members }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to create group");

    showToast(`Group "${name}" created!`, "success");
    closeModal();
    fetchGroups();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Create Group";
  }
});

// ── Init ──────────────────────────────────────────────────────
fetchGroups();
