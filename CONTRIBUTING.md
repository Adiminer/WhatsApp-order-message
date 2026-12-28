# Contributing to whatsapp-order-message

Thanks for helping small shops take cleaner WhatsApp orders!

## Quick start

```bash
git clone https://github.com/Adiminer/whatsapp-order-message.git
cd whatsapp-order-message
npm test   # node --test, no dependencies to install
```

Node.js >= 18 is the only requirement. There is no build step.

## Ways to contribute

- **New locale**: add a label set in `src/index.js` (`LOCALES`) plus a test. Darija (Latin script), Spanish and Tamazight are especially welcome.
- **Phone formats**: extend `normalizePhone` for another country, with valid/invalid test cases.
- **Examples**: a small demo page or framework snippet (React, Vue, plain HTML) under `examples/`.
- **Bug reports**: open an issue with the input, the output you got, and the output you expected.

## Pull request checklist

1. One change per PR, with a clear title (`feat: add Spanish locale`, `fix: ...`).
2. Tests added or updated, and `npm test` passes.
3. No new runtime dependencies — zero-dependency is a feature of this library.
4. README updated if the public API changes.

## Code style

Plain ES modules, no transpiler. Keep functions small and validate inputs with clear error messages, matching the existing style.
