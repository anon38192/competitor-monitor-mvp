# Competitor monitor | Offline price check

A 12 W lamp fell from **1,500 to 1,200 RUB** in two synthetic catalog exports. Both list the same SKU and variant in stock. Open the evidence to see why the report flags a 300 RUB drop.

![Price alert and its calculation](proof/price.gif)

[Yesterday](samples/yesterday.json) · [Today](samples/today.json) · [CSV](proof/changes.csv) · [Audit JSON](proof/audit.json)

## Run on PC

Use Node.js 24.19.0 and PowerShell in the project folder. No installation of packages, credentials or web server is needed.

```powershell
node monitor.mjs
Start-Process .\report\index.html
```

Select **Как проверили цену** for the calculation. Open **Все товары** for the four SKUs. L09 is explicitly sold out. S01 is absent from today's file, so its availability is unknown. K10 has no change. Both download links work offline.

## Import and server use

From the project folder on a private server with Node 24, run the CLI with two local JSON files. Linux example, untested:

```sh
node monitor.mjs samples/yesterday.json samples/today.json
```

Copy the resulting report/index.html to the PC for viewing. Both exports are embedded. No listening port or public hosting is needed. The CLI also writes report/changes.csv and report/audit.json.

Use only small, trusted synthetic inputs. The files show the exact schema. Use consecutive dates, a Moscow time with +03:00 offset, the same vendor, RUB and whole positive rubles. Each available snapshot contains 1–100 items. Use uppercase ASCII SKU codes, simple product names and variant labels, and Boolean stock values. Set today's available field to false with an empty items array for a failed source. Yesterday must be available.

## Rules and limits

The program checks vendor, SKU, name and variant exactly. A repeated SKU or a changed variant for an existing SKU stops the run. A different code is a different product. Only drops with confirmed stock on both days qualify for the headline. The largest absolute drop appears first. The audit retains both observations, signed price differences, status and the SHA-256 of both inputs.

The same inputs replace the three outputs without appending alerts. A validation failure exits with code 1 and leaves the prior report in place. Check exit status and dates before use. This is a manual comparison of sample data. No live store, scraping, scheduled jobs, external alerts or price changes.

## Checks

```powershell
node --test
```

Six tests cover the price, inventory, unavailable source, new SKU, replay, identity and input validation. Optional browser check with Chrome and Playwright 1.62.1 available to Node: `node tools/check.cjs`. Add `--capture` with sharp 0.35.6 to rebuild evidence. The test runs the CLI, opens the real report, checks keyboard navigation and widths of 360, 390 and 1280 pixels, and compares both downloads with the output files. Tested on Windows. The 11-second GIF uses two captured report states.

Source-visible portfolio demonstration. No open-source license is granted.
