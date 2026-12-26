# 50-50 🧾

Split a bill fairly: snap the receipt, tap who had what, and send everyone their share.

Free to use and free to run. There is no backend, no account and no paid API.

## Features

- **Scan a receipt or invoice photo.** Items, quantities, VAT, service charge and discounts are read on your own device. The photo is never uploaded.
- **Paste text instead.** Works with text copied from Google Lens or a list from WhatsApp.
- **Checks itself.** The app compares its total with the one printed on the receipt and highlights lines that look wrong.
- **Tap to assign.** Pick a person and tap what they had. Share an item with everyone, or give someone more shares.
- **Exact splits.** Shares always add up to the bill, down to the kobo. VAT, service, tip and discounts follow what each person ordered.
- **Who paid?** Choose the payer, add their bank details, and send each person their amount on WhatsApp.
- **Picks up where you left off.** The current bill is saved in your browser.

## Run it

```bash
npm install
npm run dev     # start the app
npm test        # run the tests
npm run build   # production build
```

## How scanning works

`src/utils/ocr.js` runs [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) (Apache-2.0) in the browser. The first scan downloads about 14 MB: the engine from jsDelivr and the models from `public/ocr`. `src/utils/receiptParser.js` turns the text into items.

`vercel.json` sets two headers that let the scanner use several CPU cores. On another host, scanning still works without them but is slower.

## Built with

React, Vite, plain CSS, PaddleOCR, html2canvas and Lucide icons.

---
*Made by OL.*
