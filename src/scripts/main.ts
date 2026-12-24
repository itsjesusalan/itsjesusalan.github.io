import { startScene } from "./scene";

const $ = <T extends Element>(q: string) => document.querySelector<T>(q)!;
const { email, cv } = document.body.dataset;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- Actions ---------- */
let toastTimer = 0;
function toast(text: string) {
  $("#toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => ($("#toast").textContent = ""), 2600);
}
async function copy(text: string, done: string, failed: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast(failed);
  }
}
const copyEmail = () => copy(email!, "Email address copied", email!);
const entries = [...document.querySelectorAll<HTMLElement>("[data-bibtex]")];
const blocked = "This browser blocked copying. Use the DOI link instead.";
const copyBibtex = () =>
  copy(entries.map((e) => e.dataset.bibtex).join("\n\n"), `${entries.length} BibTeX entries copied`, blocked);
entries.forEach((e) =>
  e.addEventListener("click", () => copy(e.dataset.bibtex!, "BibTeX entry copied", blocked)),
);
function downloadCv() {
  if (!cv) return;
  const link = document.createElement("a");
  link.href = cv;
  link.download = "";
  link.click();
}
function goTo(target: Element | null) {
  if (!target) return;
  const card = target.matches(".card");
  target.scrollIntoView({
    behavior: calm.matches ? "auto" : "smooth",
    block: card ? "center" : "start",
    inline: card ? "center" : "nearest",
  });
  if (target.matches("[data-card]")) choose(target as HTMLElement);
  document.querySelectorAll(".found").forEach((el) => el.classList.remove("found"));
  if (!target.matches("section, header")) target.classList.add("found");
}

/* ---------- Points ---------- */
const scene = startScene($<HTMLCanvasElement>("#scene"), $("#scene-name"));

/* ---------- Theme ---------- */
const THEMES = ["dark", "light"];
const root = document.documentElement;
function setTheme(name: string) {
  root.dataset.palette = name;
  $("[data-theme-name]").textContent = name[0].toUpperCase() + name.slice(1);
  try {
    localStorage.setItem("palette", name);
  } catch {}
  scene.recolor();
}
const nextTheme = () =>
  setTheme(THEMES[(THEMES.indexOf(root.dataset.palette ?? "dark") + 1) % THEMES.length]);
$("[data-theme-name]").textContent = (root.dataset.palette ?? "dark").replace(/^./, (c) => c.toUpperCase());
$("[data-next-theme]").addEventListener("click", nextTheme);

/* ---------- Project cards ---------- */
const deck = $<HTMLElement>("[data-projects]");
const cards = [...deck.querySelectorAll<HTMLElement>("[data-card]")];
function choose(card: HTMLElement) {
  cards.forEach((c) => c.querySelector("button")!.setAttribute("aria-pressed", String(c === card)));
  deck.closest<HTMLElement>("section")!.dataset.shape = card.dataset.card;
  scene.refresh();
}
cards.forEach((card) => {
  // pointermove, because scrolling also "enters" a card under a still mouse
  card.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && card.dataset.card !== deck.closest("section")!.dataset.shape) choose(card);
  });
  card.addEventListener("focusin", () => choose(card));
  card.addEventListener("click", () => choose(card));
});
// On small screens the cards slide sideways, and the one in view is chosen
deck.addEventListener("scroll", () => {
  const end = deck.scrollLeft + deck.clientWidth >= deck.scrollWidth - 4;
  const offset = (c: HTMLElement) => Math.abs(c.getBoundingClientRect().left - deck.getBoundingClientRect().left - 20);
  choose(end ? cards[cards.length - 1] : cards.reduce((a, b) => (offset(b) < offset(a) ? b : a)));
}, { passive: true });

/* ---------- Command menu ---------- */
const menu = $<HTMLDialogElement>("#menu");
const help = $<HTMLDialogElement>("#help");
const input = $<HTMLInputElement>("#menu-input");
const options = [...document.querySelectorAll<HTMLLIElement>("#menu-list li")];
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
let selected: HTMLLIElement | undefined;

function select(option?: HTMLLIElement) {
  selected = option;
  options.forEach((o) => o.setAttribute("aria-selected", String(o === option)));
  input.setAttribute("aria-activedescendant", option?.id ?? "");
  option?.scrollIntoView({ block: "nearest" });
}
const visible = () => options.filter((o) => !o.hidden);
function filter() {
  const words = plain(input.value).split(/\s+/);
  options.forEach((o) => (o.hidden = !words.every((w) => plain(o.textContent!).includes(w))));
  $<HTMLElement>("#menu-empty").hidden = visible().length > 0;
  select(visible()[0]);
}
function openMenu() {
  if (help.open) help.close();
  if (menu.open) return menu.close();
  input.value = "";
  menu.showModal();
  filter();
}
function openHelp() {
  if (!help.open) help.showModal();
}
function run(option?: HTMLLIElement) {
  if (!option) return;
  menu.close();
  const { action, href } = option.dataset;
  if (action === "copy") copyEmail();
  else if (action === "bib") copyBibtex();
  else if (action === "cv") downloadCv();
  else if (action === "help") openHelp();
  else if (action === "theme") setTheme(option.dataset.theme!.toLowerCase());
  else if (href?.startsWith("#")) goTo(document.getElementById(href.slice(1)));
  else if (href) {
    const link = document.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener";
    link.click();
  }
}
input.addEventListener("input", filter);
input.addEventListener("keydown", (e) => {
  const list = visible();
  const i = list.indexOf(selected!);
  if (e.key === "ArrowDown") select(list[(i + 1) % list.length]);
  else if (e.key === "ArrowUp") select(list[(i - 1 + list.length) % list.length]);
  else if (e.key === "Enter") run(selected);
  else return;
  e.preventDefault();
});
options.forEach((o) => {
  o.addEventListener("click", () => run(o));
  o.addEventListener("pointermove", () => o !== selected && select(o));
});
[menu, help].forEach((d) => d.addEventListener("click", (e) => e.target === d && d.close()));
document.querySelectorAll("[data-open-menu]").forEach((b) => b.addEventListener("click", openMenu));
document.querySelectorAll("[data-open-help]").forEach((b) => b.addEventListener("click", openHelp));
document.querySelectorAll("[data-copy-email]").forEach((b) => b.addEventListener("click", copyEmail));
document.querySelectorAll("[data-copy-bibtex]").forEach((b) => b.addEventListener("click", copyBibtex));
if (/mac|iphone|ipad/i.test(navigator.platform)) {
  document.querySelectorAll("kbd").forEach((k) => (k.textContent = k.textContent!.replace("Ctrl ", "⌘")));
}

/* ---------- Shortcuts ---------- */
const stops = [...document.querySelectorAll<HTMLElement>("[data-stop]")];
function step(direction: 1 | -1) {
  const tops = stops.map((s) => s.getBoundingClientRect().top);
  const next =
    direction === 1
      ? stops.find((_, i) => tops[i] > 90)
      : stops.filter((_, i) => tops[i] < -10).pop();
  goTo(next ?? null);
}
addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if ((e.metaKey || e.ctrlKey) && key === "k") {
    e.preventDefault();
    return openMenu();
  }
  if (e.metaKey || e.ctrlKey || e.altKey || menu.open || help.open) return;
  if ((e.target as Element).closest?.("input, textarea, select, [contenteditable]")) return;
  if (key === "j") step(1);
  else if (key === "k") step(-1);
  else if (key === "c") copyEmail();
  else if (key === "b") copyBibtex();
  else if (key === "d") downloadCv();
  else if (key === "t") nextTheme();
  else if (key === "?") openHelp();
});

/* ---------- Where am I ---------- */
const place = $("[data-place]");
const dots = [...document.querySelectorAll<HTMLAnchorElement>(".dots a")];
function locate() {
  const middle = innerHeight * 0.45;
  // The last part is short, so its top never reaches the middle of the screen
  const atEnd = innerHeight + scrollY >= root.scrollHeight - 4;
  const current = atEnd ? stops[stops.length - 1] : stops.filter((s) => s.getBoundingClientRect().top <= middle).pop() ?? stops[0];
  place.textContent = current.dataset.name!;
  dots.forEach((d) => {
    if (d.hash === `#${current.id}`) d.setAttribute("aria-current", "true");
    else d.removeAttribute("aria-current");
  });
}
addEventListener("scroll", locate, { passive: true });
addEventListener("resize", locate);
locate();
