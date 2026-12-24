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
const exportBtn = document.getElementById("exportBtn");

function formatMoney(n) {
  return `${n.toFixed(2).replace(".", ",")} $`;
}

function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  let ventes = 0;
  let depenses = 0;
  listEl.innerHTML = "";

  entries.forEach((item, index) => {
    if (item.type === "vente") ventes += item.amount;
    else depenses += item.amount;

    const li = document.createElement("li");
    li.className = "item";
    li.innerHTML = `
      <div class="item-info">
        <span class="item-cat">${item.category}</span>
        <span class="item-meta">${item.date}${item.note ? " · " + item.note : ""}</span>
      </div>
      <div class="item-right">
        <span class="${item.type === "vente" ? "amount-vente" : "amount-depense"}">
          ${item.type === "vente" ? "+" : "-"}${formatMoney(item.amount)}
        </span>
        <button class="del-btn" title="Supprimer" data-i="${index}">×</button>
      </div>
    `;
    listEl.appendChild(li);
  });

  totalVentesEl.textContent = formatMoney(ventes);
  totalDepensesEl.textContent = formatMoney(depenses);
  beneficeNetEl.textContent = formatMoney(ventes - depenses);

  listEl.querySelectorAll(".del-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      entries.splice(Number(btn.dataset.i), 1);
      saveAndRender();
    });
  });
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

  entries.unshift({
    type: currentType,
    amount,
    category: categoryEl.value.trim(),
    note: noteEl.value.trim(),
    date: new Date().toLocaleDateString("fr-CA")
  });

  form.reset();
  saveAndRender();
});

exportBtn.addEventListener("click", () => {
  if (entries.length === 0) return;
  const header = "Date,Type,Categorie,Montant,Note\n";
  const rows = entries
    .map((e) => `${e.date},${e.type},"${e.category}",${e.amount.toFixed(2)},"${e.note}"`)
    .join("\n");
  const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "caisse-simple.csv";
  a.click();
  URL.revokeObjectURL(url);
});

saveAndRender();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js"));
}