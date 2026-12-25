// Small enhancements only: the page reads fully without this script.

// 1. "ためしに1問": the town stage's rule — one-digit additions without carrying.
const demo = document.getElementById("demo");
const question = document.getElementById("demo-question");
const choiceButtons = [...document.querySelectorAll("#demo-choices button")];
const status = document.getElementById("demo-status");
const meter = document.getElementById("demo-meter");
const levelText = document.getElementById("demo-level");
const MAX_LEVEL = 10;
let level = 0;
let answer = 7;
let previous = "";
let locked = false;

meter.innerHTML = "<i></i>".repeat(MAX_LEVEL);
const segments = [...meter.children];

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffle(values) {
  for (let i = values.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function renderLevel() {
  segments.forEach((segment, index) => segment.classList.toggle("on", index < level));
  levelText.textContent = `${level}/${MAX_LEVEL}`;
}

function nextQuestion() {
  let a;
  let b;
  do {
    a = randomInt(1, 8);
    b = randomInt(1, 9 - a);
  } while (`${a}+${b}` === previous);
  previous = `${a}+${b}`;
  answer = a + b;
  const choices = new Set([answer]);
  while (choices.size < 4) choices.add(Math.max(0, answer + randomInt(-5, 5)));
  question.textContent = `${a}＋${b}＝？`;
  shuffle([...choices]).forEach((value, index) => {
    const button = choiceButtons[index];
    button.textContent = value;
    button.className = "";
    button.disabled = false;
  });
  locked = false;
}

function replay(className) {
  demo.classList.remove("is-boost", "is-slow");
  void demo.offsetWidth;
  demo.classList.add(className);
}

choiceButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (locked) return;
    locked = true;
    const picked = Number(button.textContent);
    const right = choiceButtons.find((candidate) => Number(candidate.textContent) === answer);
    right.classList.add("is-right");
    if (picked === answer) {
      level = Math.min(MAX_LEVEL, level + 1);
      status.textContent = level === MAX_LEVEL
        ? "せいかい！ かそくが最大の10になりました。"
        : `せいかい！ かそくが${level}になりました。`;
      replay("is-boost");
    } else {
      level = Math.max(0, level - 1);
      button.classList.add("is-wrong");
      status.textContent = `おしい！ こたえは${answer}。かそくが${level}に下がりました。`;
      replay("is-slow");
    }
    choiceButtons.forEach((candidate) => { candidate.disabled = true; });
    renderLevel();
    window.setTimeout(nextQuestion, picked === answer ? 900 : 1600);
  });
});

renderLevel();
// The first question stays as written in the HTML (4＋3) so it matches the page without JS.

// 2. The paper hyaku-masu sheet: 10 × 10 additions, the first rows filled in by hand.
const grid = document.getElementById("masu-grid");
if (grid) {
  const top = [3, 7, 1, 9, 4, 6, 2, 8, 5, 0];
  const side = [5, 2, 8, 1, 6, 9, 3, 7, 0, 4];
  const cells = ['<span class="op">＋</span>', ...top.map((n) => `<span class="head">${n}</span>`)];
  side.forEach((left, row) => {
    cells.push(`<span class="head">${left}</span>`);
    top.forEach((right, column) => {
      const filled = row < 3 || (row === 3 && column < 4);
      cells.push(filled ? `<span class="done">${left + right}</span>` : "<span></span>");
    });
  });
  grid.innerHTML = cells.join("");
}

// 3. The video loads from YouTube only after the visitor asks for it.
const launch = document.querySelector(".pv-launch");
launch?.addEventListener("click", (event) => {
  event.preventDefault();
  const iframe = document.createElement("iframe");
  iframe.src = `https://www.youtube-nocookie.com/embed/${launch.dataset.video}?autoplay=1&rel=0`;
  iframe.title = "クイズラッシュ！さんすう 紹介動画";
  iframe.allow = "autoplay; encrypted-media; picture-in-picture";
  iframe.allowFullscreen = true;
  launch.replaceWith(iframe);
  iframe.focus();
});

// 4. The store counts where its visitors come from: "lp" as written in the HTML, or what brought them to this page.
const arrived = new URLSearchParams(window.location.search);
document.querySelectorAll("a.badge").forEach((link) => {
  const store = new URL(link.href);
  ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach((key) => {
    const value = arrived.get(key);
    if (value && /^[\w.-]{1,40}$/.test(value)) store.searchParams.set(key, value);
  });
  link.href = store.href;
});
