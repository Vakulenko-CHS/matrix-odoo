/**
 * T-SER-02: serial lot name on sale.order.line (form + PDF + portal).
 *
 *   npm run studio-so-serial
 *   npm run studio-so-serial -- --apply
 */
import { authenticate, create, searchRead, write } from "../api/odoo";

const APPLY = process.argv.includes("--apply");
const FIELD = "x_studio_serial_lot";
const LABEL = "Серійний №";

const COMPUTE = `for line in self:
    m=line.env['mrp.production'].search([('sale_line_id','=',line.id),('state','!=','cancel')],limit=1)
    line['${FIELD}']=','.join(m.lot_producing_ids.mapped('name')) if m and m.lot_producing_ids else False`;

/** Studio customization that already adds column «№» (x_studio_x_so_line_uid). */
const SO_LINE_INHERIT_ID = 3819;

const SO_LINE_VIEW = {
  name: "matrix: sale order line serial lot",
  inheritId: SO_LINE_INHERIT_ID,
  arch: `<data>
  <xpath expr="//field[@name='x_studio_x_so_line_uid']" position="after">
    <field name="${FIELD}" string="${LABEL}" optional="show" readonly="1"/>
  </xpath>
</data>`,
};

/** Inherit QWeb sale.report_saleorder_document (id 2699 in prod). */
const REPORT_DOC_ID = 2699;

const REPORT_VIEW = {
  name: "matrix: sale order PDF serial lot",
  inheritId: REPORT_DOC_ID,
  arch: `<data>
  <xpath expr="//th[@name='th_description']" position="after">
    <th name="th_serial_lot" class="text-start text-nowrap">${LABEL}</th>
  </xpath>
  <xpath expr="//tr[@name='tr_product']/td[@name='td_product_name']" position="after">
    <td name="td_serial_lot" class="text-start text-nowrap">
      <span t-field="line.${FIELD}"/>
    </td>
  </xpath>
</data>`,
};

/** Portal /my/orders/<id> — sale.sale_order_portal_content */
const PORTAL_CONTENT_ID = 2766;

const PORTAL_VIEW = {
  name: "matrix: sale portal serial lot",
  inheritId: PORTAL_CONTENT_ID,
  arch: `<data>
  <xpath expr="//th[@id='product_name_header']" position="after">
    <th class="text-start" id="serial_lot_header">${LABEL}</th>
  </xpath>
  <xpath expr="//tr[@name='tr_product']/td[@name='td_product_name']" position="after">
    <td name="td_serial_lot" class="text-start text-nowrap">
      <span t-field="line.${FIELD}"/>
    </td>
  </xpath>
</data>`,
};

async function modelId(model: string): Promise<number> {
  const [m] = await searchRead<{ id: number }>("ir.model", [["model", "=", model]], ["id"], 1);
  if (!m) throw new Error(`model ${model}`);
  return m.id;
}

async function ensureField() {
  const found = await searchRead<{ id: number; compute?: string }>(
    "ir.model.fields",
    [
      ["model", "=", "sale.order.line"],
      ["name", "=", FIELD],
    ],
    ["id", "compute"],
    1,
  );
  if (found.length) {
    console.log(`ok      sale.order.line.${FIELD} id=${found[0].id}`);
    if (APPLY && found[0].compute !== COMPUTE) {
      await write("ir.model.fields", [found[0].id], { compute: COMPUTE, field_description: LABEL });
      console.log("updated compute");
    }
    return;
  }
  console.log(`${APPLY ? "CREATE" : "would"} sale.order.line.${FIELD} (compute)`);
  if (!APPLY) return;
  const id = await create("ir.model.fields", {
    name: FIELD,
    field_description: LABEL,
    model_id: await modelId("sale.order.line"),
    ttype: "char",
    compute: COMPUTE,
    store: false,
    readonly: true,
    copied: false,
    state: "manual",
  });
  console.log(`created field id=${id}`);
}

async function ensureView(
  name: string,
  inheritId: number,
  arch: string,
  viewType: "qweb" | "form",
  model: string | false,
) {
  const found = await searchRead<{ id: number }>(
    "ir.ui.view",
    [
      ["name", "=", name],
      ["inherit_id", "=", inheritId],
    ],
    ["id"],
    1,
  );
  const vals = {
    name,
    model: model === false ? false : model,
    type: viewType,
    inherit_id: inheritId,
    mode: "extension",
    arch_db: arch,
    priority: 24,
  };
  if (found.length) {
    console.log(`${APPLY ? "UPDATE" : "ok"} view ${name} id=${found[0].id}`);
    if (APPLY) {
      await write("ir.ui.view", [found[0].id], vals);
      if (model === false) await write("ir.ui.view", [found[0].id], { model: false });
    }
    return found[0].id;
  }
  console.log(`${APPLY ? "CREATE" : "would"} view ${name} parent=${inheritId}`);
  if (!APPLY) return;
  const id = await create("ir.ui.view", vals);
  if (model === false) await write("ir.ui.view", [id], { model: false });
  console.log(`created view id=${id}`);
  return id;
}

async function sample() {
  const lines = await searchRead<{ id: number; x_studio_serial_lot?: string; order_id: [number, string] }>(
    "sale.order.line",
    [["order_id.name", "=", "S00275"]],
    ["id", "x_studio_serial_lot", "order_id"],
    5,
  );
  for (const l of lines) console.log(`line ${l.id} SN=${l.x_studio_serial_lot ?? "(empty)"}`);
}

async function main() {
  await authenticate();
  await ensureField();
  await ensureView(SO_LINE_VIEW.name, SO_LINE_VIEW.inheritId, SO_LINE_VIEW.arch, "form", "sale.order");
  await ensureView(REPORT_VIEW.name, REPORT_VIEW.inheritId, REPORT_VIEW.arch, "qweb", false);
  await ensureView(PORTAL_VIEW.name, PORTAL_VIEW.inheritId, PORTAL_VIEW.arch, "qweb", false);
  await sample();
  if (!APPLY) console.log("DRY RUN — pass --apply");
}

main().catch((err) => {
  console.error("[FATAL]", err instanceof Error ? err.message : err);
  process.exit(1);
});