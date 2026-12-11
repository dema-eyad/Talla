const $ = id => document.getElementById(id);
const COLORS = {
  black: "أسود", navy: "كحلي", beige: "بيج", cream: "أبيض/كريمي", grey: "رمادي",
  brown: "بني", denim: "جينز", pink: "زهري", hotpink: "زهري قوي", burgundy: "توتي", other: "لون تاني"
};
let sections = getSections();
let allItems = [];
let imageData = null;
let chosenNew = new Set();

function fileToDataURL(file, max = 900) {
  return new Promise(res => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL("image/png"));
    };
    img.src = url;
  });
}

function fillSelects() {
  const keepType = $("type").value;
  $("type").innerHTML = Object.entries(allTypes()).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  if (keepType) $("type").value = keepType;
  if (!$("color").innerHTML) {
    $("color").innerHTML = Object.entries(COLORS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  }
}

function renderNewSections() {
  $("newSections").innerHTML = sections.map(s =>
    `<button type="button" class="chip ${chosenNew.has(s.id) ? "on" : ""}" data-id="${s.id}">${s.name}</button>`).join("");
}

function renderSectionList() {
  $("sectionList").innerHTML = sections.map(s =>
    `<span class="chip on">${s.name} <b class="x" data-id="${s.id}">×</b></span>`).join("");
}

function renderTypeList() {
  const custom = getCustomTypes();
  const base = Object.entries(TYPE_NAMES).map(([k, v]) => `<span class="chip">${v}</span>`).join("");
  const mine = custom.map(t => `<span class="chip on">${t.name} <b class="x" data-type="${t.id}">×</b></span>`).join("");
  $("typeList").innerHTML = base + mine;
}

function renderPieces() {
  const types = allTypes();
  if (!allItems.length) {
    $("pieceList").innerHTML = `<p class="hint">ما في قطع لسا. أضيفي أول قطعة من الأعلى.</p>`;
    return;
  }
  $("pieceList").innerHTML = allItems.map(i => `
    <div class="piece-row" data-id="${i.id}">
      <img src="${i.image}" alt="">
      <div class="info">
        <strong>${i.name}</strong>
        <div class="hint" style="margin:0 0 6px">${types[i.type] || ""}</div>
        <div class="chips">
          ${sections.map(s => `<button type="button" class="chip ${i.sections.includes(s.id) ? "on" : ""}" data-sec="${s.id}">${s.name}</button>`).join("")}
        </div>
      </div>
      ${i.custom ? `<button class="del" data-del="${i.id}">حذف</button>` : ""}
    </div>`).join("");
}

async function refresh() {
  allItems = await loadItems();
  fillSelects();
  renderNewSections(); renderSectionList(); renderTypeList(); renderPieces();
}

$("file").addEventListener("change", async e => {
  const f = e.target.files[0];
  if (!f) return;
  imageData = await fileToDataURL(f);
  $("preview").innerHTML = `<img src="${imageData}" alt="">`;
});

$("newSections").addEventListener("click", e => {
  const b = e.target.closest(".chip");
  if (!b) return;
  const id = b.dataset.id;
  chosenNew.has(id) ? chosenNew.delete(id) : chosenNew.add(id);
  renderNewSections();
});

$("saveBtn").addEventListener("click", async () => {
  const name = $("name").value.trim();
  if (!imageData || !name) { $("msg").textContent = "اختاري صورة واكتبي الاسم."; return; }
  if (!chosenNew.size) { $("msg").textContent = "اختاري قسم واحد على الأقل."; return; }
  await dbPut({
    id: Date.now(), custom: true, name,
    type: $("type").value, color: $("color").value, season: $("season").value,
    image: imageData, sections: [...chosenNew]
  });
  imageData = null; chosenNew = new Set();
  $("preview").innerHTML = ""; $("name").value = ""; $("file").value = "";
  $("msg").textContent = "انحفظت ✓";
  refresh();
});

// الأقسام
$("addSection").addEventListener("click", () => {
  const n = $("newSection").value.trim();
  if (!n) return;
  sections.push({ id: "s" + Date.now(), name: n });
  saveSections(sections);
  $("newSection").value = "";
  refresh();
});
$("sectionList").addEventListener("click", e => {
  const x = e.target.closest(".x");
  if (!x) return;
  if (!confirm("حذف هاد القسم؟ القطع بتضل موجودة.")) return;
  sections = sections.filter(s => s.id !== x.dataset.id);
  saveSections(sections);
  chosenNew.delete(x.dataset.id);
  refresh();
});

// الأنواع
$("addType").addEventListener("click", () => {
  const n = $("newType").value.trim();
  if (!n) return;
  const all = Object.values(allTypes());
  if (all.includes(n)) { alert("هاد النوع موجود."); return; }
  const list = getCustomTypes();
  list.push({ id: "t" + Date.now(), name: n });
  saveCustomTypes(list);
  $("newType").value = "";
  refresh();
});
$("typeList").addEventListener("click", e => {
  const x = e.target.closest(".x");
  if (!x) return;
  const id = x.dataset.type;
  const used = allItems.some(i => i.type === id);
  if (used) { alert("في قطع من هاد النوع. احذفيها أول."); return; }
  if (!confirm("حذف هاد النوع؟")) return;
  saveCustomTypes(getCustomTypes().filter(t => t.id !== id));
  refresh();
});

// تعديل أقسام قطعة / حذف قطعة
$("pieceList").addEventListener("click", async e => {
  const row = e.target.closest(".piece-row");
  if (!row) return;
  const id = Number(row.dataset.id);
  const item = allItems.find(i => i.id === id);

  const del = e.target.closest("[data-del]");
  if (del) {
    if (confirm("حذف هاي القطعة؟")) { await dbDelete(id); refresh(); }
    return;
  }
  const chip = e.target.closest("[data-sec]");
  if (chip) {
    const sec = chip.dataset.sec;
    const next = item.sections.includes(sec) ? item.sections.filter(s => s !== sec) : [...item.sections, sec];
    setOverride(id, next);
    refresh();
  }
});

// نسخ احتياطي
$("exportBtn").addEventListener("click", async () => {
  const data = {
    custom: await dbAll(), sections: getSections(),
    overrides: getOverrides(), customTypes: getCustomTypes()
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  a.download = "dress-me-backup.json";
  a.click();
});
$("importFile").addEventListener("change", async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    for (const it of data.custom || []) await dbPut(it);
    if (data.sections) saveSections(data.sections);
    if (data.overrides) localStorage.setItem("overrides", JSON.stringify(data.overrides));
    if (data.customTypes) saveCustomTypes(data.customTypes);
    sections = getSections();
    refresh();
    alert("تم الاستيراد ✓");
  } catch { alert("الملف مش صحيح."); }
});

refresh();