import "../../../web/src/styles.css";
import "./lined-doc.css";
import "./furniture.css";
import "./client.css";
import inventory from "../../../furniture/inventory.json";
import { mountShop } from "../../../web/src/shop-view.ts";
import { createLinedPane } from "./lined-doc.ts";

type Item = { slug: string; name: string };

const files = import.meta.glob("../../../furniture/beds/*/fixed.md", {
  query: "?raw",
  eager: false,
}) as Record<string, () => Promise<{ default: string } | string>>;

const items = inventory as Item[];
const listEl = document.getElementById("list")!;
const titleEl = document.getElementById("title")!;
const sizesEl = document.getElementById("sizes")!;
const noteEl = document.getElementById("note")!;
const specEl = document.getElementById("spec")!;
const specPane = createLinedPane(specEl, "check");
const shop = mountShop(document.getElementById("shop-board")!, {
  onJump: (line) => {
    const row = specPane.body.querySelector(`#check-L${line}`);
    if (!(row instanceof HTMLElement)) return;
    specPane.body.querySelectorAll(".lined-row.active").forEach((n) => n.classList.remove("active"));
    row.classList.add("active");
    row.scrollIntoView({ block: "center" });
  },
});

function modelKey(slug: string): string {
  const gas = slug.endsWith("-gas") ? "gas" : "plain";
  const model = slug.replace(/-gas$/, "").replace(/-\d+x\d+$/, "");
  return `${model}|${gas}`;
}

function sizeParts(slug: string): [number, number] {
  const m = slug.match(/(\d+)x(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : [0, 0];
}

function sizeLabel(slug: string): string {
  const [w, h] = sizeParts(slug);
  return w ? `${w}×${h}` : "один розмір";
}

function familyTitle(name: string): string {
  return name.replace(/\s+\d+х\d+/, "").replace(/,\s*$/, "");
}

/** Склад без чисел: розмір, площа, кг і ціна не розрізняють ліжка. Зайвий рядок компонента — розрізняє. */
function componentKey(text: string, slug: string): string {
  const m = slug.match(/(\d+)x(\d+)/);
  let t = text;
  if (m) {
    for (const pair of [`${m[1]}х${m[2]}`, `${m[1]}x${m[2]}`]) t = t.split(pair).join("");
  }
  const lines: string[] = [];
  for (const raw of t.split("\n")) {
    const s0 = raw.trim();
    if (!s0 || s0.startsWith("#") || s0.startsWith("//") || s0.startsWith("<!--")) continue;
    if (/^(або|і|ціна)\b/iu.test(s0) || s0.startsWith('"') || /^\d+\./.test(s0)) continue;
    const s = s0
      .replace(/\([^)]*\d[^)]*\)/gu, "")
      .replace(/-\s*[\d.,]+\s*(?:m³|m²|кг|шт\.?|m)?/gu, "")
      .replace(/\d+(?:[.,]\d+)?/gu, "")
      .replace(/\s+/g, " ")
      .trim();
    if (s) lines.push(s);
  }
  return lines.join("\n");
}

const groups = new Map<string, Item[]>();
for (const it of items) {
  const key = modelKey(it.slug);
  const list = groups.get(key) ?? [];
  list.push(it);
  groups.set(key, list);
}
for (const list of groups.values()) {
  list.sort((a, b) => {
    const [aw, ah] = sizeParts(a.slug);
    const [bw, bh] = sizeParts(b.slug);
    return aw - bw || ah - bh;
  });
}

const fileBySlug = new Map<string, string>();
for (const key of Object.keys(files)) {
  const m = key.match(/\/beds\/([^/]+)\/fixed\.md$/);
  if (m) fileBySlug.set(m[1], key);
}

async function readSpec(slug: string): Promise<string> {
  const key = fileBySlug.get(slug);
  if (!key) return "";
  const mod = await files[key]();
  return typeof mod === "string" ? mod : mod.default;
}

function clustersOf(specs: { slug: string; text: string }[]): string[][] {
  const bags = new Map<string, string[]>();
  for (const spec of specs) {
    const key = componentKey(spec.text, spec.slug);
    const bag = bags.get(key) ?? [];
    bag.push(spec.slug);
    bags.set(key, bag);
  }
  return [...bags.values()].sort((a, b) => {
    const multi = Number(b.length > 1) - Number(a.length > 1);
    if (multi) return multi;
    const [aw, ah] = sizeParts(a[0]);
    const [bw, bh] = sizeParts(b[0]);
    return aw - bw || ah - bh;
  });
}

function shortBit(line: string): string {
  const bracket = line.match(/\[([^\]]+)\]/u);
  if (bracket) return bracket[1].split(" - ")[0];
  return line.replace(/\s*\(.*$/, "").trim().slice(0, 28);
}

function familyNote(specs: { slug: string; text: string }[], clusters: string[][]): string[] {
  if (specs.length < 2) return ["Один розмір."];
  const anchor = clusters.find((group) => group.length > 1)?.[0] ?? specs[0].slug;
  const anchorSpec = specs.find((spec) => spec.slug === anchor) ?? specs[0];
  const base = new Set(componentKey(anchorSpec.text, anchorSpec.slug).split("\n"));
  const bits: string[] = [];
  const bare: string[] = [];
  for (const group of clusters) {
    const labels = group.map(sizeLabel).join(", ");
    if (group.length > 1) {
      bits.push(`${labels} — той самий склад. Міняються розмір і кількості.`);
      continue;
    }
    const text = specs.find((s) => s.slug === group[0])?.text ?? "";
    const here = new Set(componentKey(text, group[0]).split("\n"));
    const baseShort = new Set([...base].map(shortBit));
    const hereShort = new Set([...here].map(shortBit));
    const extra = [...new Set([...here].map(shortBit).filter((name) => name && !baseShort.has(name)))].slice(0, 3);
    const missing = [...new Set([...base].map(shortBit).filter((name) => name && !hereShort.has(name)))].slice(0, 2);
    const why = [extra.length ? `є ${extra.join(", ")}` : "", missing.length ? `немає ${missing.join(", ")}` : ""]
      .filter(Boolean)
      .join("; ");
    if (why) bits.push(`${labels} — інший склад: ${why}.`);
    else bare.push(labels);
  }
  if (bare.length) bits.push(`${bare.join(", ")} — інший склад.`);
  return bits;
}

let currentKey = [...groups.keys()][0] ?? "";
let currentSlug = groups.get(currentKey)?.[0]?.slug ?? "";
const specCache = new Map<string, string>();
let sizesKey = "";

const SPLIT_KEY = "beds-last-check-text";
const stack = document.getElementById("stack")!;
const split = document.getElementById("split")!;
const saved = Number(localStorage.getItem(SPLIT_KEY));
if (saved > 0.15 && saved < 0.85) stack.style.setProperty("--text-pane", `${saved * 100}%`);

split.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  const move = (ev: PointerEvent) => {
    const box = stack.getBoundingClientRect();
    const ratio = Math.min(0.85, Math.max(0.15, (ev.clientY - box.top) / box.height));
    stack.style.setProperty("--text-pane", `${ratio * 100}%`);
    localStorage.setItem(SPLIT_KEY, String(ratio));
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
});

function paintSpec(text: string) {
  specPane.setText(text);
  shop.render(text, []);
}

function markOn() {
  for (const b of listEl.querySelectorAll("button")) {
    b.classList.toggle("on", b.dataset.key === currentKey);
  }
  for (const b of sizesEl.querySelectorAll("button")) {
    b.classList.toggle("on", b.dataset.slug === currentSlug);
  }
}

async function textsFor(list: Item[]) {
  await Promise.all(
    list.map(async (it) => {
      if (!specCache.has(it.slug)) specCache.set(it.slug, await readSpec(it.slug));
    }),
  );
  return list.map((it) => ({ slug: it.slug, name: it.name, text: specCache.get(it.slug) ?? "" }));
}

function renderList() {
  listEl.replaceChildren();
  for (const [key, list] of groups) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.key = key;
    b.className = key === currentKey ? "on has-fixed" : "has-fixed";
    const card = document.createElement("span");
    card.className = "furn-card";
    const name = document.createElement("span");
    name.className = "furn-name";
    name.textContent = familyTitle(list[0].name);
    const st = document.createElement("span");
    st.className = "st";
    st.textContent = list.map((it) => sizeLabel(it.slug)).join(", ");
    card.append(name, st);
    b.append(card);
    b.addEventListener("click", () => {
      if (currentKey === key) return;
      currentKey = key;
      currentSlug = list[0].slug;
      void openFamily();
    });
    listEl.append(b);
  }
}

async function openFamily() {
  const list = groups.get(currentKey) ?? [];
  markOn();
  const specs = await textsFor(list);
  if (currentKey !== listEl.querySelector("button.on")?.dataset.key) return;
  titleEl.textContent = familyTitle(list[0]?.name ?? "");
  if (sizesKey !== currentKey) {
    const clusters = clustersOf(specs);
    const same = clusters.filter((group) => group.length > 1).flat();
    const other = clusters.filter((group) => group.length === 1).flat();
    sizesEl.replaceChildren();
    const addRow = (label: string, slugs: string[]) => {
      if (!slugs.length) return;
      const row = document.createElement("div");
      row.className = "client-size-row";
      const name = document.createElement("span");
      name.className = "client-size-label";
      name.textContent = label;
      row.append(name);
      for (const slug of slugs) {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.slug = slug;
        b.textContent = sizeLabel(slug);
        b.addEventListener("click", () => {
          if (currentSlug === slug) return;
          currentSlug = slug;
          markOn();
          paintSpec(specCache.get(slug) ?? "");
        });
        row.append(b);
      }
      sizesEl.append(row);
    };
    addRow("Той самий склад", same);
    if (same.length && other.length) {
      const sep = document.createElement("span");
      sep.className = "client-size-sep";
      sep.setAttribute("aria-hidden", "true");
      sizesEl.append(sep);
    }
    addRow("Інший склад", other);
    sizesKey = currentKey;
    const lines = familyNote(specs, clusters);
    noteEl.replaceChildren();
    noteEl.title = lines.join("\n");
    for (const line of lines) {
      const li = document.createElement("li");
      li.textContent = line;
      noteEl.append(li);
    }
    const st = listEl.querySelector(`button[data-key="${currentKey}"] .st`);
    if (st) st.textContent = clusters.map((group) => group.map(sizeLabel).join(", ")).join(" · ");
  }
  markOn();
  paintSpec(specCache.get(currentSlug) ?? "");
}

renderList();
void openFamily();
