/**
 * T-PAY-01: wages on hr.version + Employee «Прибиральниця».
 *
 *   npm run pay01-wages
 *   npm run pay01-wages -- --apply
 */
import { authenticate, create, executeKw, searchRead, write } from "../api/odoo";

const APPLY = process.argv.includes("--apply");

/** Саша Комірник → 32k/mo; вантажники 1/2 → 30k/mo (Даніїл 2025-11-25). */
const WAGES: { empId: number; wage: number; label: string }[] = [
  { empId: 30, wage: 32_000, label: "Саша Комірник" },
  { empId: 31, wage: 30_000, label: "Саша ватажник 1" },
  { empId: 32, wage: 30_000, label: "Саша вантажник 2" },
];

async function setWage(empId: number, wage: number, label: string) {
  const [e] = await searchRead<{ version_id: [number, string] | false }>(
    "hr.employee",
    [["id", "=", empId]],
    ["version_id"],
    1,
  );
  if (!e?.version_id) {
    console.log(`SKIP   ${label} — no hr.version`);
    return;
  }
  const [v] = await executeKw<{ wage: number }>("hr.version", "read", [[e.version_id[0]]], {
    fields: ["wage"],
  });
  if (v.wage === wage) {
    console.log(`ok     ${label} wage=${wage}`);
    return;
  }
  console.log(`${APPLY ? "SET" : "would"} ${label} wage ${v.wage} → ${wage}`);
  if (APPLY) await write("hr.version", [e.version_id[0]], { wage });
}

async function ensureCleaner() {
  const name = "Прибиральниця";
  const [existing] = await searchRead<{ id: number }>(
    "hr.employee",
    [["name", "=", name]],
    ["id"],
    1,
  );
  if (existing) {
    console.log(`ok     employee «${name}» id=${existing.id}`);
    return;
  }
  console.log(`${APPLY ? "CREATE" : "would"} hr.employee «${name}»`);
  if (!APPLY) return;
  const id = await create("hr.employee", { name });
  console.log(`created employee id=${id}`);
}

async function main() {
  await authenticate();
  for (const row of WAGES) await setWage(row.empId, row.wage, row.label);
  await ensureCleaner();
}

main().catch((err) => {
  console.error("[FATAL]", err instanceof Error ? err.message : err);
  process.exit(1);
});