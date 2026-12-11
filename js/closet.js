let ALL = [];
const tabsEl = document.getElementById("tabs");
const gridEl = document.getElementById("grid");
const countEl = document.getElementById("itemCount");
let current = "all";

function renderTabs() {
  const TYPES = allTypes();
  const types = ["all", ...Object.keys(TYPES)];
  tabsEl.innerHTML = types.map(t =>
    `<button class="tab ${t === current ? "active" : ""}" data-type="${t}">
       ${t === "all" ? "الكل" : TYPES[t]}
     </button>`
  ).join("");
}

function renderGrid() {
  const TYPES = allTypes();
  const list = current === "all" ? ALL : ALL.filter(i => i.type === current);
  if (countEl) countEl.textContent = `${list.length} قطع`;
  if (!list.length) {
    gridEl.innerHTML = `<div class="empty">
      <p>${ALL.length ? "ما في قطع بهاد النوع لسا." : "خزانتك فاضية لسا."}</p>
      <a class="empty-btn" href="manage.html">أضيفي أول قطعة</a>
    </div>`;
    return;
  }
  gridEl.innerHTML = list.map(i =>
    `<div class="item">
      <div class="item-img"><img src="${i.image}" alt="${i.name}"></div>
      <div class="item-meta">
        <div class="item-name">${i.name}</div>
        <div class="item-type">🏷️ ${TYPES[i.type] || ""}</div>
      </div>
    </div>`
  ).join("");
}

tabsEl.addEventListener("click", e => {
  const btn = e.target.closest(".tab");
  if (!btn) return;
  current = btn.dataset.type;
  renderTabs();
  renderGrid();
});

loadItems().then(list => { ALL = list; renderTabs(); renderGrid(); });