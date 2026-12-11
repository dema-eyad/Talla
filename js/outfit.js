let ALL = [];
let section = null;
let season = currentSeason();
let outfit = [];
let selectedId = null;

const sectionsEl = document.getElementById("sections");
const seasonsEl  = document.getElementById("seasons");
const goBtn      = document.getElementById("goBtn");
const resultEl   = document.getElementById("result");
const boardEl    = document.getElementById("board");
const editBar    = document.getElementById("editBar");
const editName   = document.getElementById("editName");
const editBtn    = document.getElementById("editBtn");
const msgEl      = document.getElementById("msg");

function currentSeason() {
  const m = new Date().getMonth() + 1;
  return (m >= 5 && m <= 9) ? "summer" : "winter";
}
const BUILTIN = ["pants", "shirt", "outer", "dress", "set", "shoes", "bag", "scarf", "neckscarf"];

function kindOf(i) {
  if (i.type === "outer") return i.name.includes("هودي") ? "top" : "coat";
  if (i.type === "shirt") return "blouse";
  return i.type;
}

function pool() {
  return ALL.filter(i =>
    i.sections.includes(section) &&
    (i.season === "all" || i.season === season)
  );
}

// ===== التنويع: ما يعيد قطع لبستيها قريب =====
function recent() {
  try { return JSON.parse(localStorage.getItem("recent") || "[]"); } catch { return []; }
}
function remember(o) {
  const r = [...o.map(i => i.id), ...recent()].slice(0, 40);
  try { localStorage.setItem("recent", JSON.stringify(r)); } catch {}
}
function pick(list, exclude = []) {
  const notExcluded = list.filter(i => !exclude.includes(i.id));
  const base = notExcluded.length ? notExcluded : list;
  const avoid = recent();
  const fresh = base.filter(i => !avoid.includes(i.id));
  const src = fresh.length ? fresh : base;
  return src[Math.floor(Math.random() * src.length)];
}

// ===== تركيب اللبسة =====
function generateOutfit() {
  const p = pool();
  const by = k => p.filter(i => kindOf(i) === k);
  const tops = [...by("blouse"), ...by("top")];
  const result = [];

  if (!by("scarf").length || !by("shoes").length || !by("bag").length) return [];

  const options = [];
  if (by("set").length) options.push("set");
  if (by("dress").length && by("pants").length) options.push("dress");
  if (tops.length && by("pants").length) options.push("top");
  if (!options.length) return [];

  const base = options[Math.floor(Math.random() * options.length)];

  if (base === "set") {
    result.push(pick(by("set")));
  } else if (base === "dress") {
    result.push(pick(by("dress")));
    result.push(pick(by("pants")));
  } else {
    const useCoat = season === "winter" && by("coat").length && by("blouse").length && Math.random() < 0.6;
    if (useCoat) {
      result.push(pick(by("coat")));
      result.push(pick(by("blouse")));
    } else {
      result.push(pick(tops));
    }
    result.push(pick(by("pants")));
  }

  result.push(pick(by("scarf")));
  if (season === "winter" && by("neckscarf").length && Math.random() < 0.4)
    result.push(pick(by("neckscarf")));
    // الأنواع اللي ضفتيها (اختياري، حد أقصى اتنين)
  Object.keys(allTypes())
    .filter(t => !BUILTIN.includes(t) && by(t).length)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2)
    .forEach(t => { if (Math.random() < 0.5) result.push(pick(by(t))); });
  result.push(pick(by("shoes")));
  result.push(pick(by("bag")));

  return result;
}

// ===== قواعد الألوان =====
const ACCENT = { pink: "pink", hotpink: "pink", burgundy: "burgundy" };

function colorsOk(o) {
  const families = new Set(o.map(i => ACCENT[i.color]).filter(Boolean));
  return families.size <= 1;
}

function generateGood() {
  for (let n = 0; n < 40; n++) {
    const o = generateOutfit();
    if (o.length && colorsOk(o)) return o;
  }
  return generateOutfit();
}

// ===== رسم اللوحة =====
function pieceHTML(i, extra = "") {
  return `<div class="piece kind-${kindOf(i)} ${i.id === selectedId ? "selected" : ""} ${extra}" data-id="${i.id}">
            <img src="${i.image}" alt="${i.name}">
          </div>`;
}

function renderBoard() {
  const one = k => outfit.find(i => kindOf(i) === k);
  const coat = one("coat"), blouse = one("blouse"), top = one("top");
  const dress = one("dress"), set = one("set"), pants = one("pants");
  const scarf = one("scarf"), neck = one("neckscarf"), bag = one("bag"), shoes = one("shoes");
  const extras = outfit.filter(i => !BUILTIN.includes(i.type));

  let main = "";
  if (coat) {
    main += `<div class="slot slot-main layered">${pieceHTML(coat)}${blouse ? pieceHTML(blouse, "under") : ""}</div>`;
  } else {
    const base = dress || set || blouse || top;
    if (base) main += `<div class="slot slot-main">${pieceHTML(base)}</div>`;
  }
  if (pants) main += `<div class="slot slot-pants">${pieceHTML(pants)}</div>`;

  const parts = [];
  if (scarf) parts.push(["scarf", scarf]);
  if (neck) parts.push(["neck", neck]);
  extras.forEach(x => parts.push(["acc", x]));
  if (bag) parts.push(["bag", bag]);
  if (shoes) parts.push(["shoes", shoes]);
  const side = parts.map(([cls, i]) => `<div class="slot slot-${cls}">${pieceHTML(i)}</div>`).join("");

  boardEl.innerHTML = `<div class="col col-main">${main}</div><div class="col col-side">${side}</div>`;

  const sel = outfit.find(i => i.id === selectedId);
  if (sel) {
    editName.textContent = sel.name;
    editBar.classList.remove("hidden");
  } else {
    editBar.classList.add("hidden");
  }
}

// ===== الأقسام (من الذاكرة) =====
function renderSections() {
  sectionsEl.innerHTML = getSections()
    .map(s => `<button class="section-btn" data-section="${s.id}">${s.name}</button>`).join("");
}

sectionsEl.addEventListener("click", e => {
  const b = e.target.closest(".section-btn");
  if (!b) return;
  section = b.dataset.section;
  document.querySelectorAll(".section-btn").forEach(x => x.classList.toggle("active", x === b));
  goBtn.disabled = false;
});

// ===== الموسم =====
function markSeason() {
  document.querySelectorAll(".season-btn").forEach(x =>
    x.classList.toggle("active", x.dataset.season === season));
}
seasonsEl.addEventListener("click", e => {
  const b = e.target.closest(".season-btn");
  if (!b) return;
  season = b.dataset.season;
  markSeason();
});
markSeason();

// ===== زر اختيار الاوتفت =====
goBtn.addEventListener("click", () => {
  outfit = generateGood();
  if (outfit.length) remember(outfit);
  selectedId = null;
  msgEl.textContent = outfit.length ? "" : "ما في قطع كافية بهاد القسم والموسم (لازم شال وبنطلون وكوتشي وشنطة).";
  resultEl.classList.remove("hidden");
  renderBoard();
});

// ===== اختيار قطعة =====
boardEl.addEventListener("click", e => {
  const el = e.target.closest(".piece");
  if (!el) return;
  const id = Number(el.dataset.id);
  selectedId = (selectedId === id) ? null : id;
  msgEl.textContent = "";
  renderBoard();
});

// ===== زر التعديل =====
editBtn.addEventListener("click", () => {
  const cur = outfit.find(i => i.id === selectedId);
  if (!cur) return;
  const kind = kindOf(cur);
  const options = pool().filter(i => kindOf(i) === kind && i.id !== cur.id);
  if (!options.length) {
    msgEl.textContent = "ما في قطعة تانية من هاد النوع بهاد القسم.";
    return;
  }
  const okOptions = options.filter(o => colorsOk(outfit.map(i => i.id === cur.id ? o : i)));
  const newItem = pick(okOptions.length ? okOptions : options, outfit.map(i => i.id));
  outfit = outfit.map(i => i.id === cur.id ? newItem : i);
  remember([newItem]);
  selectedId = newItem.id;
  msgEl.textContent = "";
  renderBoard();
});

// ===== تحميل القطع =====
loadItems().then(list => { ALL = list; renderSections(); });