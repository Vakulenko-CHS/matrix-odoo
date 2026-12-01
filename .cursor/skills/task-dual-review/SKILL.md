---
name: task-dual-review
description: >-
  Two-agent gate before client handoff or after Odoo --apply: one implements,
  one adversarially verifies against BOARD/inbound/UI. Use when the user wants
  confidence they cannot verify alone, or says "перевір рішення" / dual review.
---

# Task dual review (Matrix Odoo)

## When to use

- Client task (`T-*`) after **apply** or before **outbound**.
- User says they cannot verify alone, want two opinions, or asks for negotiation between agents.

## Roles

| Agent | Role |
|-------|------|
| **Builder** | Already did the work; summarizes only what was applied and where to check. |
| **Reviewer** | Does **not** trust builder prose. Reads `apps/tasks/BOARD.md`, matching `inbound/`, `references/internal/T-*.md`, runs read-only Odoo/scripts if creds work. |

Run Reviewer as a **separate subagent** (`Task` tool, `subagent_type: generalPurpose` or `explore`, model with reasoning). **Single shot** per round.

## Reviewer prompt (paste into Task description)

```
Role: T-PAY/T-* Reviewer (adversarial, read-only).

Repo: /home/user/Work/ChallangeSoft/Matrix/matrix-odoo
Task ID: <T-XXX-01>

1. Read apps/tasks/BOARD.md card + inbound/outbound for this task.
2. List what client was promised vs what builder claims is done.
3. If Odoo: run npm scripts dry-run or RPC read-only — do not --apply unless user asked.
4. Verdict: GO / NO-GO for telling client "готово".
5. Max 10 bullets: gaps, UI steps client must do, risks.

Do not invent blocking issues. Quote evidence (command output or file paths).
```

## Builder obligations before Reviewer

- Link inbound/outbound paths.
- State what was **not** done (e.g. payslip not Posted).
- If PDF/UI was claimed, attach how user can verify in 2 minutes.

## Outcome in chat

One table for user:

| | Builder | Reviewer |
|---|---------|----------|
| GO for client? | yes/no | yes/no |
| Client message needed? | yes/no | yes/no |
| Open risks | … | … |

If **Reviewer NO-GO** → fix or narrow client message; second review optional.

## Repo conventions

- Client source of truth: `apps/tasks/BOARD.md`, `OUTBOUND.md`.
- Odoo: no write without `--apply` and user OK.
- After meaningful gate: prepend `.ai/logs/client-tasks.md` or `odoo-db.md`, update BOARD.

## Not in scope

- Replacing user acceptance in Odoo UI (Post payslip, check journal).
- Legal/tax advice beyond what client said (e.g. "ПДФО не в Odoo").