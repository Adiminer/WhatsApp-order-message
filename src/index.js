/**
 * whatsapp-order-message
 *
 * Build clear WhatsApp order messages and wa.me links for small shops,
 * snack bars and restaurants. Zero dependencies, works in Node and browsers.
 *
 * Derived from real-world experience building WhatsApp ordering flows for
 * small food businesses in Morocco, but generic: no business logic, prices
 * or customer data from any real shop is included.
 */

const LOCALES = {
  fr: {
    newOrder: "Nouvelle commande",
    qty: "x",
    subtotal: "Sous-total",
    delivery: "Livraison",
    discount: "Remise",
    total: "Total",
    customer: "Client",
    phone: "Téléphone",
    fulfillment: {
      livraison: "Livraison",
      "a-emporter": "À emporter",
      "sur-place": "Sur place",
    },
    address: "Adresse",
    note: "Note",
    free: "Gratuite",
  },
  ar: {
    newOrder: "طلب جديد",
    qty: "×",
    subtotal: "المجموع الفرعي",
    delivery: "التوصيل",
    discount: "الخصم",
    total: "المجموع",
    customer: "الزبون",
    phone: "الهاتف",
    fulfillment: {
      livraison: "توصيل",
      "a-emporter": "للأخذ",
      "sur-place": "في المحل",
    },
    address: "العنوان",
    note: "ملاحظة",
    free: "مجاني",
  },
  es: {
    newOrder: "Nuevo pedido",
    qty: "x",
    subtotal: "Subtotal",
    delivery: "Envío",
    discount: "Descuento",
    total: "Total",
    customer: "Cliente",
    phone: "Teléfono",
    fulfillment: {
      livraison: "Entrega a domicilio",
      "a-emporter": "Para llevar",
      "sur-place": "Para comer aquí",
    },
    address: "Dirección",
    note: "Nota",
    free: "Gratis",
  },
  en: {
    newOrder: "New order",
    qty: "x",
    subtotal: "Subtotal",
    delivery: "Delivery",
    discount: "Discount",
    total: "Total",
    customer: "Customer",
    phone: "Phone",
    fulfillment: {
      livraison: "Delivery",
      "a-emporter": "Takeaway",
      "sur-place": "Dine-in",
    },
    address: "Address",
    note: "Note",
    free: "Free",
  },
};

function assert(condition, message) {
  if (!condition) throw new TypeError(message);
}

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Normalize a Moroccan phone number to international digits (no "+"),
 * the format wa.me expects. Accepts "0612345678", "+212 612-345-678",
 * "00212612345678", "212612345678", with spaces, dashes or dots.
 *
 * Moroccan numbers are 9 digits after the country code and start with
 * 5 (landline), 6 or 7 (mobile).
 *
 * @param {string} input
 * @returns {string} e.g. "212612345678"
 */
export function normalizeMoroccanPhone(input) {
  assert(typeof input === "string" && input.trim() !== "", "phone must be a non-empty string");
  let digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = "212" + digits.slice(1);
  assert(/^212[567]\d{8}$/.test(digits), `invalid Moroccan phone number: ${input}`);
  return digits;
}

/**
 * Normalize any international phone number to wa.me digits.
 * If the number looks Moroccan (starts with 0, +212 or 00212) it is
 * validated with normalizeMoroccanPhone; otherwise digits are kept as-is
 * after a basic length check.
 */
export function normalizePhone(input) {
  assert(typeof input === "string" && input.trim() !== "", "phone must be a non-empty string");
  const compact = input.replace(/[\s.\-()]/g, "");
  if (/^(\+212|00212|0[567])/.test(compact)) return normalizeMoroccanPhone(input);
  const digits = compact.replace(/^\+/, "").replace(/^00/, "");
  assert(/^\d{8,15}$/.test(digits), `invalid phone number: ${input}`);
  return digits;
}

/**
 * Format an amount in Moroccan dirhams, French style:
 * formatMAD(1234.5) === "1 234,50 DH"
 */
export function formatMAD(amount) {
  assert(Number.isFinite(amount), "amount must be a finite number");
  const rounded = roundMoney(amount);
  const sign = rounded < 0 ? "-" : "";
  const [intPart, decPart] = Math.abs(rounded).toFixed(2).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${sign}${grouped},${decPart} DH`;
}

/**
 * Compute order totals.
 * @param {Array<{qty:number, unitPrice:number}>} items
 * @param {{deliveryFee?:number, discount?:number}} [options]
 * @returns {{subtotal:number, deliveryFee:number, discount:number, total:number}}
 */
export function calculateTotals(items, options = {}) {
  assert(Array.isArray(items) && items.length > 0, "items must be a non-empty array");
  const deliveryFee = options.deliveryFee ?? 0;
  const discount = options.discount ?? 0;
  assert(Number.isFinite(deliveryFee) && deliveryFee >= 0, "deliveryFee must be >= 0");
  assert(Number.isFinite(discount) && discount >= 0, "discount must be >= 0");

  let subtotal = 0;
  for (const item of items) {
    assert(item && typeof item === "object", "each item must be an object");
    assert(Number.isFinite(item.qty) && item.qty > 0, "item.qty must be > 0");
    assert(Number.isFinite(item.unitPrice) && item.unitPrice >= 0, "item.unitPrice must be >= 0");
    subtotal += item.qty * item.unitPrice;
  }
  subtotal = roundMoney(subtotal);
  const total = roundMoney(Math.max(0, subtotal + deliveryFee - discount));
  return { subtotal, deliveryFee: roundMoney(deliveryFee), discount: roundMoney(discount), total };
}

/**
 * Build a human-readable WhatsApp order message (WhatsApp *bold* markup).
 *
 * @param {object} order
 * @param {string} [order.shopName]
 * @param {string} [order.reference]  e.g. "CMD-1234"
 * @param {Array<{name:string, qty:number, unitPrice:number, options?:string[]}>} order.items
 * @param {{name?:string, phone?:string}} [order.customer]
 * @param {{type:"livraison"|"a-emporter"|"sur-place", address?:string}} [order.fulfillment]
 * @param {number} [order.deliveryFee]
 * @param {number} [order.discount]
 * @param {string} [order.note]
 * @param {"fr"|"ar"|"en"|"es"} [order.locale]
 * @param {(amount:number)=>string} [order.formatMoney] custom money formatter
 * @returns {string}
 */
export function buildOrderMessage(order) {
  assert(order && typeof order === "object", "order must be an object");
  const locale = order.locale ?? "fr";
  const t = LOCALES[locale];
  assert(t, `unsupported locale: ${locale} (use fr, ar, en or es)`);
  const money = order.formatMoney ?? formatMAD;
  const totals = calculateTotals(order.items, {
    deliveryFee: order.deliveryFee,
    discount: order.discount,
  });

  const lines = [];
  const title = order.shopName ? `${t.newOrder} — ${order.shopName}` : t.newOrder;
  lines.push(`*${title}*`);
  if (order.reference) lines.push(`#${order.reference}`);
  lines.push("");

  for (const item of order.items) {
    assert(typeof item.name === "string" && item.name.trim() !== "", "item.name is required");
    const lineTotal = money(roundMoney(item.qty * item.unitPrice));
    lines.push(`• ${item.qty} ${t.qty} ${item.name} — ${lineTotal}`);
    if (Array.isArray(item.options)) {
      for (const opt of item.options) lines.push(`    + ${opt}`);
    }
  }

  lines.push("");
  lines.push(`${t.subtotal}: ${money(totals.subtotal)}`);
  if (totals.deliveryFee > 0) lines.push(`${t.delivery}: ${money(totals.deliveryFee)}`);
  if (totals.discount > 0) lines.push(`${t.discount}: -${money(totals.discount)}`);
  lines.push(`*${t.total}: ${money(totals.total)}*`);

  const details = [];
  if (order.customer?.name) details.push(`${t.customer}: ${order.customer.name}`);
  if (order.customer?.phone) details.push(`${t.phone}: ${order.customer.phone}`);
  if (order.fulfillment?.type) {
    const label = t.fulfillment[order.fulfillment.type];
    assert(label, `unknown fulfillment type: ${order.fulfillment.type}`);
    details.push(label);
    if (order.fulfillment.address) details.push(`${t.address}: ${order.fulfillment.address}`);
  }
  if (order.note) details.push(`${t.note}: ${order.note}`);
  if (details.length > 0) {
    lines.push("");
    lines.push(...details);
  }
  return lines.join("\n");
}

/**
 * Build a wa.me click-to-chat link with a prefilled message.
 * @param {string} phone shop phone, any common format
 * @param {string} message
 * @returns {string} https://wa.me/<digits>?text=<encoded>
 */
export function buildWhatsAppLink(phone, message) {
  assert(typeof message === "string" && message.trim() !== "", "message must be a non-empty string");
  return `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(message)}`;
}

/**
 * Convenience: order object -> wa.me link in one call.
 */
export function buildOrderLink(shopPhone, order) {
  return buildWhatsAppLink(shopPhone, buildOrderMessage(order));
}

export const SUPPORTED_LOCALES = Object.keys(LOCALES);
