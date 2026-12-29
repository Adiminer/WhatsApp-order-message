import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeMoroccanPhone,
  normalizePhone,
  formatMAD,
  calculateTotals,
  buildOrderMessage,
  buildWhatsAppLink,
  buildOrderLink,
} from "../src/index.js";

test("normalizeMoroccanPhone accepts local format", () => {
  assert.equal(normalizeMoroccanPhone("0612345678"), "212612345678");
  assert.equal(normalizeMoroccanPhone("0712345678"), "212712345678");
  assert.equal(normalizeMoroccanPhone("0522123456"), "212522123456");
});

test("normalizeMoroccanPhone accepts international formats with separators", () => {
  assert.equal(normalizeMoroccanPhone("+212 612-345-678"), "212612345678");
  assert.equal(normalizeMoroccanPhone("00212612345678"), "212612345678");
  assert.equal(normalizeMoroccanPhone("212.612.345.678"), "212612345678");
});

test("normalizeMoroccanPhone rejects invalid numbers", () => {
  assert.throws(() => normalizeMoroccanPhone("06123456"), /invalid Moroccan/);
  assert.throws(() => normalizeMoroccanPhone("0812345678"), /invalid Moroccan/);
  assert.throws(() => normalizeMoroccanPhone(""), /non-empty/);
  assert.throws(() => normalizeMoroccanPhone("+33612345678"), /invalid Moroccan/);
});

test("normalizePhone passes through non-Moroccan numbers", () => {
  assert.equal(normalizePhone("+33 6 12 34 56 78"), "33612345678");
  assert.equal(normalizePhone("0612345678"), "212612345678");
  assert.throws(() => normalizePhone("123"), /invalid phone/);
});

test("formatMAD formats French style", () => {
  assert.equal(formatMAD(45), "45,00 DH");
  assert.equal(formatMAD(1234.5), "1 234,50 DH");
  assert.equal(formatMAD(0), "0,00 DH");
  assert.equal(formatMAD(19.999), "20,00 DH");
  assert.equal(formatMAD(-10), "-10,00 DH");
});

test("calculateTotals sums items, fee and discount", () => {
  const totals = calculateTotals(
    [
      { qty: 2, unitPrice: 35 },
      { qty: 1, unitPrice: 15.5 },
    ],
    { deliveryFee: 10, discount: 5 },
  );
  assert.deepEqual(totals, { subtotal: 85.5, deliveryFee: 10, discount: 5, total: 90.5 });
});

test("calculateTotals never goes below zero and validates input", () => {
  assert.equal(calculateTotals([{ qty: 1, unitPrice: 10 }], { discount: 50 }).total, 0);
  assert.throws(() => calculateTotals([]), /non-empty/);
  assert.throws(() => calculateTotals([{ qty: 0, unitPrice: 10 }]), /qty/);
  assert.throws(() => calculateTotals([{ qty: 1, unitPrice: -1 }]), /unitPrice/);
});

const sampleOrder = {
  shopName: "Snack Exemple",
  reference: "CMD-1001",
  items: [
    { name: "Tacos poulet", qty: 2, unitPrice: 35, options: ["Sauce algérienne", "Sans oignon"] },
    { name: "Jus d'avocat", qty: 1, unitPrice: 20 },
  ],
  customer: { name: "Yassine", phone: "0612345678" },
  fulfillment: { type: "livraison", address: "Hay Riad, Rabat" },
  deliveryFee: 10,
};

test("buildOrderMessage renders a complete French order", () => {
  const msg = buildOrderMessage(sampleOrder);
  assert.match(msg, /\*Nouvelle commande — Snack Exemple\*/);
  assert.match(msg, /#CMD-1001/);
  assert.match(msg, /2 x Tacos poulet — 70,00 DH/);
  assert.match(msg, /\+ Sauce algérienne/);
  assert.match(msg, /Sous-total: 90,00 DH/);
  assert.match(msg, /Livraison: 10,00 DH/);
  assert.match(msg, /\*Total: 100,00 DH\*/);
  assert.match(msg, /Client: Yassine/);
  assert.match(msg, /Adresse: Hay Riad, Rabat/);
});

for (const [region, currency] of [["fr-FR", "EUR"], ["fr-DZ", "DZD"]]) {
  test(`buildOrderMessage uses the ${currency} formatter throughout the order`, () => {
    const money = new Intl.NumberFormat(region, { style: "currency", currency });
    const message = buildOrderMessage({
      ...sampleOrder,
      locale: "en",
      discount: 2.5,
      formatMoney: money.format,
    });
    const lines = message.split("\n");
    assert.ok(lines.includes(`• 2 x Tacos poulet — ${money.format(70)}`));
    assert.ok(lines.includes(`Subtotal: ${money.format(90)}`));
    assert.ok(lines.includes(`Delivery: ${money.format(10)}`));
    assert.ok(lines.includes(`Discount: -${money.format(2.5)}`));
    assert.ok(lines.includes(`*Total: ${money.format(97.5)}*`));
    assert.doesNotMatch(message, / DH/);
  });
}

test("buildOrderMessage supports Arabic labels", () => {
  const msg = buildOrderMessage({ ...sampleOrder, locale: "ar" });
  assert.match(msg, /طلب جديد/);
  assert.match(msg, /المجموع/);
});

test("buildOrderMessage rejects unknown locale and fulfillment", () => {
  assert.throws(() => buildOrderMessage({ ...sampleOrder, locale: "de" }), /unsupported locale/);
  assert.throws(
    () => buildOrderMessage({ ...sampleOrder, fulfillment: { type: "drone" } }),
    /unknown fulfillment/,
  );
});

test("buildWhatsAppLink encodes the message", () => {
  const link = buildWhatsAppLink("0612345678", "Bonjour, je commande 2 tacos");
  assert.equal(link, "https://wa.me/212612345678?text=Bonjour%2C%20je%20commande%202%20tacos");
});

test("buildOrderLink combines message and link", () => {
  const link = buildOrderLink("+212612345678", sampleOrder);
  assert.ok(link.startsWith("https://wa.me/212612345678?text="));
  const decoded = decodeURIComponent(link.split("?text=")[1]);
  assert.match(decoded, /Total: 100,00 DH/);
});
