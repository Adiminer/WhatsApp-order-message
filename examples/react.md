# React checkout button

Use the cart and customer details you already have in your React app to
build an order link. The customer opens WhatsApp and reviews the prefilled
message before sending it; the button does not send anything automatically.

For now, the library is not published to npm. Clone the repository and
copy this example into `examples/CheckoutButton.jsx`, or adjust the
relative import below to point to your local copy of `src/index.js`.

```jsx
import React, { useState } from "react";
import { buildOrderLink, normalizePhone } from "../src/index.js";

export function CheckoutButton({ shopPhone, items, customer }) {
  const [error, setError] = useState("");

  function handleCheckout() {
    setError("");

    try {
      normalizePhone(shopPhone);
    } catch {
      setError("The shop phone number is invalid. Please contact the shop.");
      return;
    }

    let link;
    try {
      link = buildOrderLink(shopPhone, {
        items,
        customer,
        fulfillment: { type: "a-emporter" },
        locale: "en",
      });
    } catch {
      setError("Please check your cart before placing an order.");
      return;
    }

    window.open(link, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      <button type="button" onClick={handleCheckout}>
        Order on WhatsApp
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
```

For example, render the component with your own shop number and your cart
state. These values are illustrative:

```jsx
<CheckoutButton
  shopPhone={shopPhone}
  items={[{ name: "Vegetable wrap", qty: 2, unitPrice: 25 }]}
  customer={{ name: "Example customer" }}
/>
```

Use the **shop's** number for `shopPhone`, not the customer's number. For
Moroccan numbers, the helper accepts local and international formats.
International numbers from other countries receive a basic digit/length
check; the library cannot verify that a number has a WhatsApp account. An
invalid number displays an accessible error instead of opening a link.
If the cart is empty or invalid, the second validation displays a cart
error and also leaves the customer on the checkout page.

The message contains the supplied customer details, so include only the
information needed for the order. Keep the link generation inside the click
handler so the browser treats the new tab as a user-initiated action.
