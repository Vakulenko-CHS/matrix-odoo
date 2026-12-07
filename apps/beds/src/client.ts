import "../../../web/src/styles.css";
import "./lined-doc.css";
import "./furniture.css";
import "./client.css";
import inventory from "../../../furniture/inventory.json";
import { mountShop } from "../../../web/src/shop-view.ts";
import { createLinedPane } from "./lined-doc.ts";

type Item = { slug: string; name: string };

const files = import.meta.glob("../../../furniture/beds/*/{fixed,upd-1,upd-2}.md", {
  query: "?raw",
  eager: false,
}) as Record<string, () => Promise<{ default: string } | string>>;

/** shortcut: last-check hides upd 4 until Lira laminate is confirmed; set false to show fixed.md */
const LAST_CHECK_BEFORE_UPD4 = true;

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

const SKIP_LINE =
  /^(або|і може бути|і|ціна|значення атрибута|впливає на цех|<<)/iu;
const QTY_TAIL = /[\s]*[-–—]\s*[\d.,]+\s*(?:m³|m²|кг|шт\.?|m)?(?=\s*\/\/|\s*$)/iu;

/** Склад без свого розміру і кількостей. Інший артикул або атрибут — розрізняє. */
function componentKey(text: string, slug: string): string {
  const m = slug.match(/(\d+)x(\d+)/);
  const own = m ? [`${m[1]}х${m[2]}`, `${m[1]}x${m[2]}`] : [];
  const lines: string[] = [];
  for (const raw of text.split("\n")) {
    let s0 = raw.replace(/<!--.*?-->/gu, "").trim();
    if (!s0 || s0.startsWith("#") || s0.startsWith("//") || s0.startsWith('"') || /^\d+\./.test(s0)) {
      continue;
    }
    if (SKIP_LINE.test(s0)) continue;
    for (const pair of own) s0 = s0.split(pair).join("");
    s0 = s0.replace(/\([^)]*\d[^)]*\)/gu, "").replace(/\{[^}]*\d[^}]*\}/gu, "");
    s0 = s0.replace(QTY_TAIL, "").replace(/\s*\/\/.*$/u, "").replace(/\s+/g, " ").trim();
    if (s0) lines.push(s0);
  }
  lines.sort((a, b) => a.localeCompare(b, "uk"));
  return lines.join("\n");
}

function stemLine(line: string): string {
  return line
    .replace(/\s*\(%[^)]*\)/gu, "")
    .replace(/\s*\/\/.*$/u, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("uk");
}

function bitName(line: string): string {
  const visible = line.replace(/\s*\(%[^)]*\)/gu, "").replace(/\s*\/\/.*$/u, "").replace(QTY_TAIL, "").replace(/\s+/g, " ").trim();
  const named = visible.match(/\]\s+(.+)$/u);
  const bracket = visible.match(/\[([^\]]+)\]/u);
  if (named && !/^Ліжко\b/iu.test(named[1])) return named[1].trim();
  if (bracket) return bracket[1];
  return visible.slice(0, 48);
}

function attrMarks(line: string): string[] {
  const off = [...line.matchAll(/%([^%]+)❌%/gu)].map((m) => m[1]);
  const at = [...line.matchAll(/@\s*([^%=]+)=/gu)].map((m) => m[1].trim());
  return [...off, ...at];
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
type SnapKind = "fixed" | "upd-1" | "upd-2";
const rank: Record<SnapKind, number> = LAST_CHECK_BEFORE_UPD4
  ? { "upd-2": 2, "upd-1": 1, fixed: 0 }
  : { fixed: 2, "upd-2": 1, "upd-1": 0 };
for (const key of Object.keys(files)) {
  const m = key.replace(/\\/g, "/").match(/\/beds\/([^/]+)\/(fixed|upd-1|upd-2)\.md$/);
  if (!m) continue;
  const slug = m[1];
  const kind = m[2] as SnapKind;
  const prev = fileBySlug.get(slug);
  const prevKind = (prev?.match(/\/(fixed|upd-1|upd-2)\.md$/)?.[1] ?? "fixed") as SnapKind;
  if (!prev || rank[kind] > rank[prevKind]) fileBySlug.set(slug, key);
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
    const key = componentKey(spec.text, spec.slug).toLocaleLowerCase("uk");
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

function whyOther(baseLines: string[], hereLines: string[]): string {
  const left = [...baseLines];
  const extra: string[] = [];
  const missing: string[] = [];
  const attrs: string[] = [];
  for (const line of hereLines) {
    const stem = stemLine(line);
    const idx = left.findIndex((was) => stemLine(was) === stem);
    if (idx < 0) {
      extra.push(bitName(line));
      continue;
    }
    const was = left.splice(idx, 1)[0];
    const lost = attrMarks(was).filter((name) => !attrMarks(line).includes(name));
    const gained = attrMarks(line).filter((name) => !attrMarks(was).includes(name));
    attrs.push(...lost, ...gained);
  }
  for (const was of left) missing.push(bitName(was));
  const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
  let extraU = uniq(extra);
  let missingU = uniq(missing);
  const both = extraU.filter((name) => missingU.includes(name));
  extraU = extraU.filter((name) => !both.includes(name));
  missingU = missingU.filter((name) => !both.includes(name));
  const parts = [
    extraU.length ? `є ${extraU.join(", ")}` : "",
    missingU.length ? `немає ${missingU.join(", ")}` : "",
    uniq(attrs).length ? `змінений атрибут: ${uniq(attrs).join(", ")}` : "",
  ].filter(Boolean);
  return parts.join("; ");
}

function mainCluster(clusters: string[][]): string[] {
  return clusters.reduce((best, group) => (group.length > best.length ? group : best), clusters[0] ?? []);
}

function familyNote(specs: { slug: string; text: string }[], clusters: string[][]): string[] {
  if (specs.length < 2) return ["Один розмір."];
  const main = mainCluster(clusters);
  const anchorSpec = specs.find((spec) => spec.slug === main[0]) ?? specs[0];
  const base = componentKey(anchorSpec.text, anchorSpec.slug).split("\n").filter(Boolean);
  const mainLabels = main.map(sizeLabel).join(", ");
  const bits: string[] = [];
  for (const group of clusters) {
    const labels = group.map(sizeLabel).join(", ");
    if (group === main || (group.length === main.length && group.every((slug, i) => slug === main[i]))) {
      if (main.length > 1) bits.push(`${labels} — той самий склад. Міняються розмір і кількості.`);
      continue;
    }
    const text = specs.find((s) => s.slug === group[0])?.text ?? "";
    const here = componentKey(text, group[0]).split("\n").filter(Boolean);
    const why = whyOther(base, here);
    if (group.length > 1) {
      bits.push(
        `${labels} — між собою той самий склад, інакше ніж ${mainLabels}${why ? `: ${why}` : "."}`,
      );
      continue;
    }
    bits.push(`${labels} — інший склад${why ? `: ${why}` : "."}`);
  }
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
  const on = listEl.querySelector("button.on");
  if (!(on instanceof HTMLButtonElement) || currentKey !== on.dataset.key) return;
  titleEl.textContent = familyTitle(list[0]?.name ?? "");
  if (sizesKey !== currentKey) {
    const clusters = clustersOf(specs);
    const main = mainCluster(clusters);
    const same = main.length > 1 ? main : [];
    const sameSet = new Set(same);
    const other = specs.map((spec) => spec.slug).filter((slug) => !sameSet.has(slug));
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

const copyBtn = document.getElementById("copy-ref") as HTMLButtonElement;
type TextMark = { line: number; col: number };

function markInSpec(node: Node, offset: number): TextMark | null {
  const el = node instanceof Element ? node : node.parentElement;
  const row = el?.closest(".lined-row");
  if (!(row instanceof HTMLElement) || !specPane.body.contains(row)) return null;
  const m = /-L(\d+)$/.exec(row.id);
  const line = m ? Number(m[1]) : 0;
  if (!line) return null;
  const text = (row.textContent ?? "").replace(/\u00a0/g, "");
  const col = text.length ? Math.max(1, Math.min(text.length + 1, offset + 1)) : 1;
  return { line, col };
}

function hideCopy() {
  copyBtn.hidden = true;
}

function showCopyForSelection() {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed) {
    hideCopy();
    return;
  }
  const a = markInSpec(sel.anchorNode!, sel.anchorOffset);
  const b = markInSpec(sel.focusNode!, sel.focusOffset);
  if (!a || !b) {
    hideCopy();
    return;
  }
  const range = sel.getRangeAt(0);
  const box = range.getBoundingClientRect();
  if (!box.width && !box.height) {
    hideCopy();
    return;
  }
  copyBtn.hidden = false;
  const left = Math.min(window.innerWidth - 220, Math.max(8, box.left));
  const top = Math.max(8, box.top - 32);
  copyBtn.style.left = `${left}px`;
  copyBtn.style.top = `${top}px`;
  copyBtn.dataset.startLine = String(Math.min(a.line, b.line));
  copyBtn.dataset.endLine = String(Math.max(a.line, b.line));
  const start = a.line < b.line || (a.line === b.line && a.col <= b.col) ? a : b;
  const end = start === a ? b : a;
  copyBtn.dataset.startCol = String(start.col);
  copyBtn.dataset.endCol = String(end.col);
  copyBtn.dataset.picked = sel.toString();
}

document.addEventListener("selectionchange", () => {
  requestAnimationFrame(showCopyForSelection);
});
specPane.body.addEventListener("scroll", hideCopy, { passive: true });

copyBtn.addEventListener("mousedown", (e) => e.preventDefault());
copyBtn.addEventListener("click", async () => {
  const name = items.find((it) => it.slug === currentSlug)?.name ?? titleEl.textContent ?? "";
  const sl = copyBtn.dataset.startLine ?? "";
  const eln = copyBtn.dataset.endLine ?? "";
  const sc = copyBtn.dataset.startCol ?? "";
  const ec = copyBtn.dataset.endCol ?? "";
  const picked = copyBtn.dataset.picked ?? "";
  const pack = `${name}\n${sl}:${sc} - ${eln}:${ec}\n\n\`\`\`\n${picked}\n\`\`\``;
  await navigator.clipboard.writeText(pack);
  copyBtn.textContent = "Скопійовано";
  window.setTimeout(() => {
    copyBtn.textContent = "Скопіювати з референсом";
    hideCopy();
  }, 800);
});

renderList();
void openFamily();
