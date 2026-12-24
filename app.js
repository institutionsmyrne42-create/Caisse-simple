const STORAGE_KEY = "caisse_simple_entries";
let entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let currentType = "vente";

const btnVente = document.getElementById("btnVente");
const btnDepense = document.getElementById("btnDepense");
const form = document.getElementById("entryForm");
const amountEl = document.getElementById("amount");
const categoryEl = document.getElementById("category");
const noteEl = document.getElementById("note");
const listEl = document.getElementById("list");
const totalVentesEl = document.getElementById("totalVentes");
const totalDepensesEl = document.getElementById("totalDepenses");
const beneficeNetEl = document.getElementById("beneficeNet");
const countVentesEl = document.getElementById("countVentes");
const countDepensesEl = document.getElementById("countDepenses");
const marginRateEl = document.getElementById("marginRate");
const ratioTextEl = document.getElementById("ratioText");
const ratioFillEl = document.getElementById("ratioFill");
const searchInput = document.getElementById("searchInput");
const filterTypeEl = document.getElementById("filterType");
const breakdownEl = document.getElementById("categoryBreakdown");
const exportBtn = document.getElementById("exportBtn");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const importJsonInput = document.getElementById("importJsonInput");
const clearAllBtn = document.getElementById("clearAllBtn");

function formatMoney(n) {
  return `${n.toFixed(2).replace(".", ",")} $`;
}

function escapeCsv(val) {
  return `"${String(val ?? "").replace(/"/g, '""')}"`;
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
  });
});

function renderStats() {
  let ventes = 0;
  let depenses = 0;
  let nVentes = 0;
  let nDepenses = 0;
  const byCat = {};

  entries.forEach((e) => {
    if (e.type === "vente") {
      ventes += e.amount;
      nVentes++;
    } else {
      depenses += e.amount;
      nDepenses++;
    }
    const key = e.category || "Autre";
    byCat[key] = (byCat[key] || 0) + e.amount;
  });

  const net = ventes - depenses;
  const margin = ventes > 0 ? Math.round((net / ventes) * 100) : 0;
  const totalFlow = ventes + depenses;
  const ratio = totalFlow > 0 ? Math.round((ventes / totalFlow) * 100) : 0;

  totalVentesEl.textContent = formatMoney(ventes);
  totalDepensesEl.textContent = formatMoney(depenses);
  beneficeNetEl.textContent = formatMoney(net);
  countVentesEl.textContent = `${nVentes} opération${nVentes > 1 ? "s" : ""}`;
  countDepensesEl.textContent = `${nDepenses} opération${nDepenses > 1 ? "s" : ""}`;
  marginRateEl.textContent = `Marge : ${margin} %`;
  ratioTextEl.textContent = `${ratio} % ventes`;
  ratioFillEl.style.width = `${ratio}%`;

  const entriesCat = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const maxCat = entriesCat[0]?.[1] || 1;
  breakdownEl.innerHTML = entriesCat.length
    ? entriesCat
        .map(
          ([cat, val]) => `
        <div class="bar-row">
          <div class="bar-meta"><span>${cat}</span><strong>${formatMoney(val)}</strong></div>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.round((val / maxCat) * 100)}%"></div></div>
        </div>`
        )
        .join("")
    : `<p class="subtitle">Aucune donnée pour le moment.</p>`;
}

function renderList() {
  const q = (searchInput?.value || "").trim().toLowerCase();
  const typeFilter = filterTypeEl?.value || "all";

  const filtered = entries.filter((item) => {
    const matchType = typeFilter === "all" || item.type === typeFilter;
    const matchText =
      !q ||
      item.category.toLowerCase().includes(q) ||
      (item.note || "").toLowerCase().includes(q);
    return matchType && matchText;
  });

  listEl.innerHTML = "";
  if (!filtered.length) {
    listEl.innerHTML = `<li class="item"><span class="item-meta">Aucune écriture correspondante.</span></li>`;
    return;
  }

  filtered.forEach((item) => {
    const realIndex = entries.indexOf(item);
    const li = document.createElement("li");
    li.className = "item";
    li.innerHTML = `
      <div>
        <div class="item-cat">${item.category}</div>
        <div class="item-meta">${item.date}${item.note ? " · " + item.note : ""}</div>
      </div>
      <div class="item-right">
        <span class="${item.type === "vente" ? "amount-vente" : "amount-depense"}">
          ${item.type === "vente" ? "+" : "-"}${formatMoney(item.amount)}
        </span>
        <button class="del-btn" title="Supprimer" data-i="${realIndex}">×</button>
      </div>
    `;
    listEl.appendChild(li);
  });

  listEl.querySelectorAll(".del-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      entries.splice(Number(btn.dataset.i), 1);
      saveAndRender();
    });
  });
}

function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  renderStats();
  renderList();
}

btnVente.addEventListener("click", () => {
  currentType = "vente";
  btnVente.classList.add("active");
  btnDepense.classList.remove("active");
});

btnDepense.addEventListener("click", () => {
  currentType = "depense";
  btnDepense.classList.add("active");
  btnVente.classList.remove("active");
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const amount = parseFloat(amountEl.value);
  if (isNaN(amount) || amount <= 0) return;

  const rawCat = categoryEl.value.trim();
  const category = rawCat ? rawCat.charAt(0).toUpperCase() + rawCat.slice(1) : "Autre";

  entries.unshift({
    type: currentType,
    amount,
    category,
    note: noteEl.value.trim(),
    date: new Date().toLocaleDateString("fr-CA")
  });

  form.reset();
  saveAndRender();
});

searchInput?.addEventListener("input", renderList);
filterTypeEl?.addEventListener("change", renderList);

exportBtn.addEventListener("click", () => {
  if (!entries.length) return;
  const header = "Date,Type,Categorie,Montant,Note\n";
  const rows = entries
    .map((e) => [e.date, e.type, escapeCsv(e.category), e.amount.toFixed(2), escapeCsv(e.note)].join(","))
    .join("\n");
  const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "caisse-simple.csv";
  a.click();
  URL.revokeObjectURL(url);
});

exportJsonBtn?.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "caisse-simple-backup.json";
  a.click();
  URL.revokeObjectURL(url);
});

importJsonInput?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed)) return;
    entries = parsed;
    saveAndRender();
  } catch {
    alert("Fichier JSON invalide.");
  }
  e.target.value = "";
});

clearAllBtn?.addEventListener("click", () => {
  if (!confirm("Effacer toutes les écritures locales ?")) return;
  entries = [];
  saveAndRender();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

saveAndRender();
