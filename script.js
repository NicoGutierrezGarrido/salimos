const asides = [
  "Ni lo intentes",
  "Ese botón no se queda quieto",
  "Ya está decidido",
];

const foods = [
  ["🍕", "Pizza"],
  ["🍔", "Hamburguesa"],
  ["🌮", "Tacos"],
  ["🍣", "Sushi"],
  ["🍝", "Pasta"],
  ["🥗", "Ensalada"],
  ["🍜", "Ramen"],
  ["🍰", "Postre"],
  ["🍦", "Helado"],
  ["☕", "Café"],
];

const plans = [
  ["🎬", "Cine"],
  ["🌳", "Parque"],
  ["🚶", "Caminata"],
  ["🎮", "Juegos"],
  ["🎳", "Bolos"],
  ["🎤", "Música"],
  ["🖼️", "Museo"],
  ["🚲", "Bici"],
  ["🏖️", "Playa"],
  ["🎲", "Lo que sea"],
];

const times = ["11:00", "13:00", "16:00", "18:30", "19:30", "21:00"];

const ask = document.getElementById("ask");
const choices = document.getElementById("choices");
const when = document.getElementById("when");
const summary = document.getElementById("summary");
const yesBtn = document.getElementById("yes");
const noBtn = document.getElementById("no");
const anchor = document.getElementById("no-anchor");
const aside = document.getElementById("aside");
const toWhen = document.getElementById("to-when");
const toSummary = document.getElementById("to-summary");
const calPrev = document.getElementById("cal-prev");
const calNext = document.getElementById("cal-next");
const calTitle = document.getElementById("cal-title");
const calGrid = document.getElementById("cal-grid");
const pickedWhen = document.getElementById("picked-when");
const summaryText = document.getElementById("summary-text");
const copyBtn = document.getElementById("copy-summary");
const copied = document.getElementById("copied");

const selectedFood = new Set();
const selectedPlan = new Set();
const today = new Date();
today.setHours(0, 0, 0, 0);

let fleeing = false;
let done = false;
let asideIndex = 0;
let lastAsideAt = 0;
let lastFleeAt = 0;
let view = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedDate = null;
let selectedTime = "";
let summaryValue = "";

function pickSpot(width, height, clientX, clientY) {
  const pad = 16;
  const maxX = Math.max(pad, window.innerWidth - width - pad);
  const maxY = Math.max(pad, window.innerHeight - height - pad);
  const yes = yesBtn.getBoundingClientRect();
  const margin = 28;

  for (let i = 0; i < 24; i += 1) {
    const x = pad + Math.random() * (maxX - pad);
    const y = pad + Math.random() * (maxY - pad);
    const hitsYes = !(
      x + width < yes.left - margin ||
      x > yes.right + margin ||
      y + height < yes.top - margin ||
      y > yes.bottom + margin
    );
    const nearPointer =
      Math.hypot(x + width / 2 - clientX, y + height / 2 - clientY) < 140;
    if (!hitsYes && !nearPointer) {
      return { x, y, rot: Math.round(Math.random() * 16 - 8) };
    }
  }

  return {
    x: clientX < window.innerWidth / 2 ? maxX : pad,
    y: clientY < window.innerHeight / 2 ? maxY : pad,
    rot: 0,
  };
}

function showAside() {
  const now = performance.now();
  if (now - lastAsideAt < 500) return;
  lastAsideAt = now;
  aside.textContent = asides[asideIndex % asides.length];
  asideIndex += 1;
}

function flee(clientX, clientY, force) {
  if (done) return;
  const now = performance.now();
  if (!force && now - lastFleeAt < 160) return;
  lastFleeAt = now;

  const rect = noBtn.getBoundingClientRect();

  if (!fleeing) {
    anchor.style.width = `${rect.width}px`;
    anchor.style.height = `${rect.height}px`;
    document.body.appendChild(noBtn);
    noBtn.style.position = "fixed";
    noBtn.style.left = `${rect.left}px`;
    noBtn.style.top = `${rect.top}px`;
    noBtn.style.width = `${rect.width}px`;
    void noBtn.offsetWidth;
    noBtn.classList.add("is-fleeing");
    fleeing = true;
  }

  const next = pickSpot(rect.width, rect.height, clientX, clientY);
  noBtn.style.left = `${next.x}px`;
  noBtn.style.top = `${next.y}px`;
  noBtn.style.transform = `rotate(${next.rot}deg)`;
  showAside();
}

function pointerIsClose(clientX, clientY) {
  const rect = noBtn.getBoundingClientRect();
  const reach = Math.max(rect.width, rect.height) * 0.5 + 42;
  return (
    Math.hypot(
      clientX - (rect.left + rect.width / 2),
      clientY - (rect.top + rect.height / 2)
    ) < reach
  );
}

function showScreen(screen) {
  for (const item of [ask, choices, when, summary]) {
    item.hidden = item !== screen;
  }
  const heading = screen.querySelector("h1");
  if (heading) heading.focus();
}

function choiceKey(emoji, label) {
  return `${emoji} ${label}`;
}

function renderChoices(container, items, selected) {
  for (const [emoji, label] of items) {
    const key = choiceKey(emoji, label);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option";
    button.setAttribute("aria-pressed", "false");
    const icon = document.createElement("span");
    icon.className = "emoji";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = emoji;
    button.append(icon, document.createTextNode(label));
    button.addEventListener("click", () => {
      if (selected.has(key)) selected.delete(key);
      else selected.add(key);
      button.setAttribute("aria-pressed", selected.has(key) ? "true" : "false");
      toWhen.disabled = selectedFood.size + selectedPlan.size === 0;
    });
    container.appendChild(button);
  }
}

function stamp(date) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

function formatWhen(date, time) {
  const day = date.toLocaleDateString("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return `${day}, ${time}`;
}

function updatePickedWhen() {
  pickedWhen.textContent =
    selectedDate && selectedTime ? formatWhen(selectedDate, selectedTime) : "";
  toSummary.disabled = !(selectedDate && selectedTime);
}

function renderCalendar() {
  const monthLabel = view.toLocaleDateString("es", { month: "long", year: "numeric" });
  calTitle.textContent = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);
  calPrev.disabled =
    view.getFullYear() === today.getFullYear() && view.getMonth() === today.getMonth();

  calGrid.replaceChildren();
  const firstWeekday = (new Date(view.getFullYear(), view.getMonth(), 1).getDay() + 6) % 7;
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();

  for (let i = 0; i < firstWeekday; i += 1) {
    const pad = document.createElement("span");
    calGrid.appendChild(pad);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(view.getFullYear(), view.getMonth(), day);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "day";
    button.textContent = String(day);
    button.setAttribute(
      "aria-label",
      date.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })
    );
    const past = stamp(date) < stamp(today);
    button.disabled = past;
    if (stamp(date) === stamp(today)) button.classList.add("is-today");
    const selected = selectedDate && stamp(date) === stamp(selectedDate);
    button.setAttribute("aria-pressed", selected ? "true" : "false");
    button.addEventListener("click", () => {
      selectedDate = date;
      renderCalendar();
      updatePickedWhen();
    });
    calGrid.appendChild(button);
  }
}

function renderTimes() {
  const container = document.getElementById("time-options");
  for (const time of times) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "time";
    button.textContent = time;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      selectedTime = time;
      for (const item of container.querySelectorAll(".time")) {
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      }
      updatePickedWhen();
    });
    container.appendChild(button);
  }
}

function listOf(values) {
  return [...values].join(", ");
}

function buildSummary() {
  const lines = ["¿Salimos?", ""];
  if (selectedFood.size) lines.push(`Comida: ${listOf(selectedFood)}`);
  if (selectedPlan.size) lines.push(`Panorama: ${listOf(selectedPlan)}`);
  lines.push(`Cuándo: ${formatWhen(selectedDate, selectedTime)}`);
  return lines.join("\n");
}

function copyWithSelection() {
  const area = document.createElement("textarea");
  area.value = summaryValue;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.focus();
  area.select();
  area.setSelectionRange(0, area.value.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

function selectSummaryText() {
  const range = document.createRange();
  range.selectNodeContents(summaryText);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

async function copySummary() {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(summaryValue);
      copied.textContent = "Copiado";
      return;
    }
  } catch {
    // The click can still copy through the older path below.
  }

  if (copyWithSelection()) {
    copied.textContent = "Copiado";
    return;
  }

  selectSummaryText();
  copied.textContent = "Texto seleccionado. Cópialo desde el menú.";
}

document.addEventListener("mousemove", (event) => {
  if (done) return;
  if (pointerIsClose(event.clientX, event.clientY)) {
    flee(event.clientX, event.clientY, false);
  }
});

noBtn.addEventListener("mouseenter", (event) => {
  flee(event.clientX, event.clientY, false);
});

noBtn.addEventListener(
  "touchstart",
  (event) => {
    event.preventDefault();
    const touch = event.changedTouches[0];
    flee(touch.clientX, touch.clientY, true);
  },
  { passive: false }
);

noBtn.addEventListener("click", (event) => {
  event.preventDefault();
  flee(event.clientX, event.clientY, true);
});

yesBtn.addEventListener("click", () => {
  if (done) return;
  done = true;
  noBtn.hidden = true;
  showScreen(choices);
});

toWhen.addEventListener("click", () => {
  showScreen(when);
});

document.getElementById("back-to-choices").addEventListener("click", () => {
  showScreen(choices);
});

toSummary.addEventListener("click", () => {
  summaryValue = buildSummary();
  summaryText.textContent = summaryValue;
  copied.textContent = "";
  showScreen(summary);
});

document.getElementById("back-to-when").addEventListener("click", () => {
  showScreen(when);
});

copyBtn.addEventListener("click", () => {
  copySummary();
});

calPrev.addEventListener("click", () => {
  view = new Date(view.getFullYear(), view.getMonth() - 1, 1);
  renderCalendar();
});

calNext.addEventListener("click", () => {
  view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
  renderCalendar();
});

window.addEventListener("resize", () => {
  if (!fleeing || done) return;
  const rect = noBtn.getBoundingClientRect();
  const x = Math.min(Math.max(16, rect.left), window.innerWidth - rect.width - 16);
  const y = Math.min(Math.max(16, rect.top), window.innerHeight - rect.height - 16);
  noBtn.style.left = `${x}px`;
  noBtn.style.top = `${y}px`;
});

renderChoices(document.getElementById("food-options"), foods, selectedFood);
renderChoices(document.getElementById("plan-options"), plans, selectedPlan);
renderTimes();
renderCalendar();
