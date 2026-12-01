/**
 * T-PAY-01: wages on hr.version + Employee «Прибиральниця».
 *
 *   npm run pay01-wages
 *   npm run pay01-wages -- --apply
 */
import { authenticate, create, executeKw, searchRead, write } from "../api/odoo";

const APPLY = process.argv.includes("--apply");

/** Денна ставка (Даніїл 2026-11-27). Повний payroll — `npm run pay01-payroll`. */
const WAGES: { empId: number; wage: number; label: string }[] = [
  { empId: 30, wage: 1455, label: "Саша Комірник" },
  { empId: 31, wage: 1364, label: "Саша ватажник 1" },
  { empId: 32, wage: 1364, label: "Саша вантажник 2" },
];
const CLEANER_WAGE = 6800;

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
    await setWage(existing.id, CLEANER_WAGE, name);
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