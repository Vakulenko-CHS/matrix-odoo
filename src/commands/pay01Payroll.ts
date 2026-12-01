/**
 * T-PAY-01: payroll structure + contracts (daily warehouse / monthly cleaner).
 *
 *   npm run pay01-payroll
 *   npm run pay01-payroll -- --apply
 *   npm run pay01-payroll -- --apply --payslip   # draft Dec 2026 payslips
 */
import { authenticate, create, executeKw, searchRead, write } from "../api/odoo";

const APPLY = process.argv.includes("--apply");
const WITH_PAYSLIP = process.argv.includes("--payslip");

/** Internal code in DB; client-facing rule names set in ensureRuleLabels. */
const STRUCT_NAME = "matrix: warehouse accrual pay";

const RULE_LABELS: Record<string, string> = {
  BASIC: "Нарахування зарплати",
  GROSS: "Нарахування (податкова база)",
  NET: "Сума до виплати",
};
const STRUCT_TYPE_NAME = "Робітник";
const CONTRACT_START = "2026-10-22";

const DAILY = {
  30: { wage: 1455, label: "Саша Комірник" },
  31: { wage: 1364, label: "Саша ватажник 1" },
  32: { wage: 1364, label: "Саша вантажник 2" },
} as const;

const CLEANER_ID = 34;
const CLEANER_WAGE = 6800;
const DEFAULT_WORK_DAYS = 22;

const BASIC_CODE = "BASIC";
const NET_CODE = "NET";

/** emp ids 30–32 = daily; 34 = monthly. Не залежимо від wage_type у БД. */
/** Odoo 19 payroll: `version`, not `contract`. */
const BASIC_PYTHON = `# T-PAY-01 matrix: daily × WORK100 for loaders; fixed for cleaner
DAILY_EMP = (30, 31, 32)
days = 0.0
for line in payslip.worked_days_line_ids:
    if line.code == 'WORK100':
        days += line.number_of_days
wage = version.wage
if employee.id in DAILY_EMP:
    if not days:
        days = 22.0
    result = wage * days
else:
    result = wage
`;

async function structureTypeId(): Promise<number> {
  const [t] = await searchRead<{ id: number }>(
    "hr.payroll.structure.type",
    [["name", "=", STRUCT_TYPE_NAME]],
    ["id"],
    1,
  );
  if (!t) throw new Error(`structure type ${STRUCT_TYPE_NAME}`);
  return t.id;
}

async function ensureStructure(typeId: number): Promise<number> {
  const found = await searchRead<{ id: number }>(
    "hr.payroll.structure",
    [["name", "=", STRUCT_NAME]],
    ["id"],
    1,
  );
  if (found.length) {
    console.log(`ok      structure «${STRUCT_NAME}» id=${found[0].id}`);
    return found[0].id;
  }
  console.log(`${APPLY ? "CREATE" : "would"} structure «${STRUCT_NAME}»`);
  if (!APPLY) return 0;
  const [reg] = await searchRead<{ id: number }>(
    "hr.payroll.structure",
    [["name", "=", "Regular Pay"]],
    ["id"],
    1,
  );
  const id = await executeKw<number>("hr.payroll.structure", "copy", [reg!.id], {
    default: { type_id: typeId },
  });
  await write("hr.payroll.structure", [id], { name: STRUCT_NAME });
  console.log(`created structure id=${id}`);
  return id;
}

async function ensureRules(structId: number) {
  const rules = await searchRead<{ id: number; code: string }>(
    "hr.salary.rule",
    [["struct_id", "=", structId]],
    ["id", "code"],
    50,
  );
  const basic = rules.find((r) => r.code === BASIC_CODE);
  if (basic) {
    console.log(`${APPLY ? "UPDATE" : "ok"} rule ${BASIC_CODE}`);
    if (APPLY)
      await write("hr.salary.rule", [basic.id], {
        amount_python_compute: BASIC_PYTHON,
        amount_select: "code",
        condition_select: "none",
      });
  } else console.log(`MISSING ${BASIC_CODE} on struct ${structId}`);

  for (const r of rules) {
    const label = RULE_LABELS[r.code];
    if (label && APPLY) {
      await write("hr.salary.rule", [r.id], { name: label });
      console.log(`LABEL  ${r.code} → ${label}`);
    }
    if (r.code === "GROSS") {
      console.log(`${APPLY ? "DISABLE" : "would disable"} rule GROSS (duplicate line on slip)`);
      if (APPLY)
        await write("hr.salary.rule", [r.id], {
          condition_select: "python",
          condition_python: "result = False",
        });
    }
    if (["ATTACH_SALARY", "ASSIG_SALARY", "CHILD_SUPPORT", "DEDUCTION"].includes(r.code)) {
      console.log(`${APPLY ? "DISABLE" : "would disable"} rule ${r.code}`);
      if (APPLY)
        await write("hr.salary.rule", [r.id], {
          condition_select: "python",
          condition_python: "result = False",
        });
    }
  }

  const net = rules.find((r) => r.code === NET_CODE);
  if (net && APPLY) {
    await write("hr.salary.rule", [net.id], {
      amount_select: "code",
      amount_python_compute: "result = categories['BASIC']",
      condition_select: "none",
    });
    console.log(`UPDATE ${NET_CODE}`);
  }
}

async function patchVersion(
  empId: number,
  vals: Record<string, unknown>,
  label: string,
) {
  const [e] = await searchRead<{ version_id: [number, string] | false }>(
    "hr.employee",
    [["id", "=", empId]],
    ["version_id"],
    1,
  );
  if (!e?.version_id) {
    console.log(`SKIP   ${label} — no version`);
    return;
  }
  console.log(`${APPLY ? "PATCH" : "would"} ${label} ${JSON.stringify(vals)}`);
  if (APPLY) await write("hr.version", [e.version_id[0]], vals);
}

async function patchEmployees(typeId: number, structId: number) {
  for (const [id, row] of Object.entries(DAILY)) {
    await patchVersion(
      Number(id),
      {
        wage: row.wage,
        schedule_pay: "monthly",
        structure_type_id: typeId,
        structure_id: structId || undefined,
        contract_date_start: CONTRACT_START,
      },
      row.label,
    );
  }
  await patchVersion(
    CLEANER_ID,
    {
      wage: CLEANER_WAGE,
      schedule_pay: "monthly",
      structure_type_id: typeId,
      structure_id: structId || undefined,
      contract_date_start: "2026-11-26",
    },
    "Прибиральниця",
  );
  if (!structId) return;
  for (const empId of [...Object.keys(DAILY).map(Number), CLEANER_ID]) {
    console.log(`${APPLY ? "SET" : "would"} employee ${empId} structure_id=${structId}`);
    if (APPLY) await write("hr.employee", [empId], { structure_id: structId });
  }
}

async function draftPayslipsDec2026() {
  const period = { date_from: "2026-12-01", date_to: "2026-12-31" };
  for (const empId of [...Object.keys(DAILY).map(Number), CLEANER_ID]) {
    const exists = await searchRead("hr.payslip", [
      ["employee_id", "=", empId],
      ["date_from", "=", period.date_from],
    ], ["id"], 1);
    if (exists.length) {
      console.log(`ok      payslip emp ${empId} Dec 2026`);
      continue;
    }
    console.log(`${APPLY ? "CREATE" : "would"} payslip emp ${empId} Dec 2026`);
    if (!APPLY) continue;
    const structId = (
      await searchRead<{ id: number }>(
        "hr.payroll.structure",
        [["name", "=", STRUCT_NAME]],
        ["id"],
        1,
      )
    )[0]?.id;
    const empLabel =
      empId === CLEANER_ID
        ? "Прибиральниця"
        : DAILY[empId as keyof typeof DAILY]?.label ?? `emp ${empId}`;
    const psId = await create("hr.payslip", {
      employee_id: empId,
      name: `Розрахунок ${empLabel} — грудень 2026`,
      struct_id: structId,
      ...period,
    });
    const lines = await searchRead<{ id: number; code: string }>(
      "hr.payslip.worked_days",
      [["payslip_id", "=", psId]],
      ["id", "code"],
      10,
    );
    const work = lines.find((l) => l.code === "WORK100");
    if (work && empId !== CLEANER_ID) {
      await write("hr.payslip.worked_days", [work.id], { number_of_days: DEFAULT_WORK_DAYS });
    }
    await executeKw("hr.payslip", "compute_sheet", [[psId]]);
    console.log(`payslip id=${psId} computed (draft, not confirmed)`);
  }
}

async function main() {
  await authenticate();
  const typeId = await structureTypeId();
  const structId = await ensureStructure(typeId);
  if (structId) await ensureRules(structId);
  await patchEmployees(typeId, structId);
  if (WITH_PAYSLIP) await draftPayslipsDec2026();
  if (!APPLY) console.log("DRY RUN — pass --apply");
}

main().catch((err) => {
  console.error("[FATAL]", err instanceof Error ? err.message : err);
  process.exit(1);
});