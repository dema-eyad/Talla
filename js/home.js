// ===== جمل الترحيب =====
const GREET = {
  morning: ["صباح الخير يا حلوة ☀️", "صباحك ورد! شو مزاجك اليوم؟", "يلا نبدأ اليوم بلبسة تفتح النفس 🌸"],
  noon:    ["نهارك سعيد! جاهزة لطلعة حلوة؟", "أهلاً بكِ! وين رايحة اليوم؟", "شو مزاجك هلأ؟ لبسة هادية ولا جريئة؟"],
  evening: ["مساء الخير! جاهزة لبسة بكرة؟", "مساء الورد 🌙 خلينا نجهز لبكرة", "أهلاً أهلاً! خزانتك مشتاقة إلك"],
  night:   ["سهرانة؟ خلينا نجهز لبسة بكرة 🌙", "ليلة هادية! جهزي لبسة بكرة من هلأ"]
};
const ANYTIME = [
  "أهلاً بكِ دايماً في طَلّة ✨",
  "كيف مزاجك اليوم؟ خلي لبستك تحكي عنو",
  "كل يوم إطلالة جديدة، من خزانتك إنتي",
  "اليوم يومك، والإطلالة إلك ✨"
];

function pickGreeting() {
  const h = new Date().getHours();
  const key = h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "noon" : h < 22 ? "evening" : "night";
  const pool = [...GREET[key], ...ANYTIME];
  return pool[Math.floor(Math.random() * pool.length)];
}

const greetEl = document.getElementById("greeting");
let lastGreet = "";
function showGreeting() {
  let g;
  do { g = pickGreeting(); } while (g === lastGreet);
  lastGreet = g;
  greetEl.classList.add("fade");
  setTimeout(() => { greetEl.textContent = g; greetEl.classList.remove("fade"); }, 600);
}
showGreeting();
setInterval(showGreeting, 4500);

// ===== الحلقة ثلاثية الأبعاد =====
const ring = document.getElementById("ring");
const stage = document.getElementById("stage");

const shuffled = [...ITEMS].sort(() => Math.random() - 0.5);
const chosen = [];
const usedTypes = {};
for (const it of shuffled) {
  if ((usedTypes[it.type] || 0) < 2) { chosen.push(it); usedTypes[it.type] = (usedTypes[it.type] || 0) + 1; }
  if (chosen.length === 8) break;
}

const radius = Math.min(150, window.innerWidth / 2 - 60);
const step = chosen.length ? 360 / chosen.length : 0;
ring.innerHTML = chosen.map((it, i) =>
  `<div class="card3d" style="transform: rotateY(${i * step}deg) translateZ(${radius}px)">
     <img src="${it.image}" alt="${it.name}">
   </div>`).join("");

let angle = 0, speed = 0.25, dragging = false, lastX = 0;

function loop() {
  if (!dragging) angle += speed;
  ring.style.transform = `translateZ(-${radius}px) rotateX(-8deg) rotateY(${angle}deg)`;
  requestAnimationFrame(loop);
}
loop();

stage.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointermove", e => {
  if (!dragging) return;
  angle += (e.clientX - lastX) * 0.5;
  lastX = e.clientX;
});
["pointerup", "pointercancel"].forEach(ev => stage.addEventListener(ev, () => { dragging = false; }));