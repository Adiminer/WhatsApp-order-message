# whatsapp-order-message

Build clear WhatsApp order messages and `wa.me` links for small shops, snack bars and restaurants. Zero dependencies, works in Node.js (>= 18) and in the browser. Labels in French, Arabic and English, with Moroccan phone-number and dirham helpers.

Many small food businesses take orders on WhatsApp but receive messy, incomplete messages: no quantities, no total, no address. This tiny library turns a structured cart into one clean, complete message the owner can act on immediately — and a click-to-chat link that opens WhatsApp with that message prefilled.

## Install

```bash
npm install whatsapp-order-message
```

> Not published to npm yet — for now, clone this repo and import from `src/index.js`, or use it as a starting point for your own ordering page.

## Usage

```js
import { buildOrderLink, buildOrderMessage } from "whatsapp-order-message";

const order = {
  shopName: "Snack Exemple",
  reference: "CMD-1001",
  items: [
    { name: "Tacos poulet", qty: 2, unitPrice: 35, options: ["Sauce algérienne", "Sans oignon"] },
    { name: "Jus d'avocat", qty: 1, unitPrice: 20 },
  ],
  customer: { name: "Yassine", phone: "0612345678" },
  fulfillment: { type: "livraison", address: "Hay Riad, Rabat" },
  deliveryFee: 10,
  locale: "fr", // "fr" | "ar" | "en"
};

console.log(buildOrderMessage(order));
// *Nouvelle commande — Snack Exemple*
// #CMD-1001
//
// • 2 x Tacos poulet — 70,00 DH
//     + Sauce algérienne
//     + Sans oignon
// • 1 x Jus d'avocat — 20,00 DH
//
// Sous-total: 90,00 DH
// Livraison: 10,00 DH
// *Total: 100,00 DH*
//
// Client: Yassine
// Téléphone: 0612345678
// Livraison
// Adresse: Hay Riad, Rabat

const link = buildOrderLink("0612345678", order);
// https://wa.me/212612345678?text=...
```

## API

| Function | What it does |
| --- | --- |
| `buildOrderMessage(order)` | Structured order → formatted WhatsApp message |
| `buildWhatsAppLink(phone, message)` | Phone + text → `https://wa.me/...` link |
| `buildOrderLink(shopPhone, order)` | Both steps in one call |
| `calculateTotals(items, { deliveryFee, discount })` | Subtotal / fee / discount / total, rounded to centimes |
| `normalizeMoroccanPhone(input)` | `0612345678`, `+212 612-345-678`, `00212...` → `212612345678` (validated) |
| `normalizePhone(input)` | Same for Moroccan numbers, basic validation for other countries |
| `formatMAD(amount)` | `1234.5` → `"1 234,50 DH"` |

Fulfillment types: `"livraison"`, `"a-emporter"`, `"sur-place"`. Pass `formatMoney` in the order to use another currency formatter.

`buildOrderMessage` replaces `*`, `_` and `~` in item names, options, shop and customer names, addresses and notes with their fullwidth equivalents (`＊`, `＿`, `～`). This keeps the symbols visible without applying WhatsApp formatting. For example, `Menu *XL*` appears as `Menu ＊XL＊`. The heading and total still use bold formatting.

## Why

Built from experience making WhatsApp ordering flows for small Moroccan snack businesses, where orders arriving organised — items, options, total, address — saves the owner from long back-and-forth chats. The library itself is generic and contains no data from any real business.

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Good places to start are labelled `good first issue`: new locales, phone formats for other countries, examples, and tests.

## License

[MIT](LICENSE)
