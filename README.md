# Open Publisher

**A full desktop-publishing application modelled on Microsoft Publisher** — build newsletters, brochures, flyers, business cards, greeting cards, calendars, certificates, menus, postcards, résumés, web pages and books with frame-based layout, then print or export PDF, HTML and PNG.

Open Publisher implements the feature set documented in *Using Microsoft® Publisher 2010* (Brien Posey), chapter by chapter. It is a free, offline desktop app for Windows (with macOS/Linux builds too), created with Electron + vanilla web technology — no account, no cloud, your documents stay on your PC.

---

## ⬇️ Get the Windows .exe

### Easiest way (pre-built, from GitHub Actions)

1. Push/open this repository on GitHub and open the **Actions** tab → **Build Windows EXE** → latest successful run.
2. Download the **`Open-Publisher-Windows`** artifact and unzip it. Inside:
   - **`Open-Publisher-Setup-1.0.0.exe`** — the installer: installs Open Publisher, creates Start-menu and desktop shortcuts, and registers `.opub` files.
   - **`Open-Publisher-Portable-1.0.0.exe`** — portable version: just double-click to run, nothing installed (handy on a USB stick).
3. Run the .exe. Windows SmartScreen may warn about an unsigned app — choose **More info → Run anyway** (the app is open source; you can inspect every line).

> Tagged releases (`v1.0.0`, …) also attach both .exe files directly to the **GitHub Release** page.

### Build it yourself (any OS builds Windows .exe)

```bash
npm ci            # install Electron + electron-builder
npm run check     # static checks (syntax, templates, catalogues)
npm run dist:win  # builds dist/Open-Publisher-Setup-*.exe + Open-Publisher-Portable-*.exe
```

Requires Node.js 18+. On Windows GitHub Actions (`windows-latest`) this runs automatically on every push — see [`.github/workflows/build-windows.yml`](.github/workflows/build-windows.yml).

### Run without building

```bash
npm install       # once
npm start         # Electron desktop app
# — or in a browser —
npm run start:web # serves the app at http://127.0.0.1:8734
```

---

## ✨ Features — mapped to the Publisher 2010 book

| Book chapter | Open Publisher feature |
|---|---|
| **Ch.1 Introduction** | Ribbon interface with contextual tabs, **Backstage** (purple *File* tab), Quick Access toolbar, status bar with zoom/word count/page info, PDF/HTML export |
| **Ch.2 Getting Started** | **Page sizes** (Letter, Legal, Tabloid, A3/A4/A5/A6, envelopes, postcard, business/greeting card, poster, web… + custom), **orientation**, **margin presets + custom margins**, **grid guides** (toggle, spacing), **ruler guides** (drag from rulers, multiple, high-precision snapping, drag ⊕ to move the zero mark, double-click to reset), **units** (in/cm/mm/pt/picas), **rulers** (toggle, follows zoom), **page backgrounds** (solid/gradient/pattern/picture), **templates** (15 built-in + save your own `.oput`), **save/open** (.opub + autosave) |
| **Ch.3 Visual elements** | **Text boxes** with full rich text (fonts, sizes, colour, highlight, B/I/U/strike, alignment, line spacing, bullets/numbering, indents), **pictures** (insert file/URL/drag-&-drop, crop offset/zoom, **transparency**, brightness/contrast/saturation/sepia/hue, **tint**, B&W/sepia/vivid presets, **picture styles & shapes** — circle, star, arch…, **captions**, gradient/pattern/texture frames), **34 shapes** (fills: solid/**gradient/texture/pattern/picture**, outline styles, **shadow**, **3-D bevel & tilt**), **layering** (bring forward/send backward, Selection Pane with hide/rename), searchable **clip-art gallery** (24 built-in artworks), lines & connectors with arrow ends, picture-number **symbols** palette |
| **Ch.4 Designs & layouts** | **Calendars** (any month/year, photo + notes), **postcards**, **greeting cards**, invitations, certificates, menus, book covers, **20 colour schemes** that recolour the whole document, **WordArt** (arch up/down, wave, circle, outline, shadow, gradient…), **building blocks** (pre-made header/footer/callout/contact blocks + save your own selections) |
| **Ch.5 Longer documents** | **Linked text boxes** (overflow flows box→box→page, ⛓ link badges, ⤓ overflow warnings, break/link tools), **master pages** (shared headers/footers/page numbers), **Word import** (.docx → linked pages), text-box **columns**, vertical alignment & **AutoFit** (shrink/grow), text wrap |
| **Ch.6 Tables** | Insert tables (rows×cols), **styles** (Light/Medium/Dark/banded…), header row & banded rows, add/delete rows & columns, **merge cells**, per-cell fill/text colour, draggable column widths, **import spreadsheets (CSV/TSV)**, **charts** (column/bar/line/pie/area with editable data, titles, legends, data labels) |
| **Ch.7 Finalizing** | **Design Checker** (overflow, blank frames, low contrast, off-page objects, missing pictures — click an issue to jump to it), **document properties/metadata**, **Business Information** (company details + logo, reused via fields everywhere), spell-check while typing, word count |
| **Ch.8 Printing** | Exact-size printing/PDF, **Pack and Go wizard** (document + pictures + font list ZIP), colour-model & spot-colour notes for commercial printers, current-page printing |
| **Ch.9 Publishing online** | **Web publication type** with fixed-width layout, **export an HTML website** (single self-contained .html), PNG page images |
| **Ch.10 Bulk mailing** | **Mail merge**: CSV recipients, tick/filter recipients (field conditions), insert `<<Merge Fields>>`, preview results record-by-record, **finish & merge** → merged pages in-document or a ZIP of per-recipient .opub files, **e-mail merge** (.eml ZIP), merge error checker |

Plus: **undo/redo history**, multi-select & **grouping**, alignment/distribution tools, rotation, snap-to-grid/guides/objects, rubber-band selection, two-page view, zoom (Fit Page/100%/slider/Ctrl+wheel), **15 templates** (newsletter, tri-fold brochure, flyer, business card, greeting card, invitation, certificate, calendar, postcard, résumé, menu, web page, book cover, welcome sample), keyboard shortcuts throughout, crash-recovery autosave.

### Keyboard shortcuts

| Keys | Action |
|---|---|
| `Ctrl+N / O / S / P` | New (Backstage) / Open / Save / Print settings |
| `Ctrl+Z` / `Ctrl+Y` | Undo / Redo |
| `Ctrl+C / X / V / D` | Copy / Cut / Paste / Duplicate |
| `Ctrl+G` / `Ctrl+Shift+G` | Group / Ungroup |
| `Delete` | Delete selection |
| `Arrow keys` (`Shift`=×10) | Nudge selection |
| `Tab` / `Shift+Tab` | Cycle objects on the page |
| `Ctrl+wheel`, `Ctrl+= / - / 0` | Zoom |

---

## 📁 File formats

- **`.opub`** — Open Publisher's native document format (portable JSON; everything — frames, pictures, masters, mail-merge data — inside one file). Save/Open from the Backstage or `Ctrl+S/O`.
- **`.oput`** — custom templates: *Save As → Save as Template*, reopen from *File → New*.
- **Import:** `.docx` Word documents (→ linked text pages), `.csv/.tsv` spreadsheets (→ tables), image files (or just drag & drop onto the page), online picture URLs.
- **Export:** **PDF** (exact page size via the print dialog; native “Save as PDF” in the desktop app), **HTML website**, **PNG per page** (180 DPI, zipped), **Pack and Go ZIP**, mail-merge ZIPs (.opub / .eml).

> ### A note on classic `.pub` files
> Microsoft's original `.pub` format is a proprietary binary format that was never documented, so no independent app can open those files directly. If you have an old `.pub` publication: open it once in Microsoft Publisher, export a PDF, and rebuild the layout here with the templates (it takes minutes) — or simply start fresh. Everything you save in Open Publisher exports cleanly to PDF/HTML/PNG for sharing.

---

## 🗂 Project structure

```
index.html                  App shell: title bar, ribbon, panes, status bar
css/app.css                 Publisher-style ribbon UI + print stylesheet
js/utils.js                 Helpers: colour, CSV, ZIP writer/reader, fields
js/model.js                 Document model, page sizes, 20 colour schemes,
                            34 shapes, 24 clip-arts, object factories
js/templates.js             15 templates incl. calendar generator
js/render.js                Page/object rendering, linked-text flow engine,
                            rulers, thumbnails, charts, WordArt SVG
js/interactions.js          Drag/move/resize/rotate, tools, guides, keyboard
js/dialogs.js               Page Setup, galleries, Design Checker, help…
js/io.js                    .opub save/open, Word/CSV import, PDF/HTML/PNG
                            export, Pack & Go, mail-merge output
js/ribbon.js                Ribbon actions, Backstage, Properties pane
js/main.js                  State + startup (Welcome sample / autosave)
electron/main.js            Desktop window, native menus, PDF export
electron/preload.js         Safe renderer↔desktop bridge
scripts/check.js            `npm run check` — syntax + template tests
electron/smoke.js           `npm run smoke` — full in-Chromium smoke test
.github/workflows/build-windows.yml   Builds the Windows .exe installers
assets/, build/             App icons (png/ico/icns)
```

## 🧪 Development

```bash
npm run check     # syntax-check every file, generate every template, verify catalogues
npm run smoke     # load the real app in Electron/Chromium, exercise all object types,
                  # editing, undo, linked flow, calendar, mail merge, exports; saves a screenshot
npm run dist:win  # Windows Setup + Portable .exe into dist/
```

The app works fully offline: the Electron build bundles everything, and the web version needs no server beyond static files. Autosave keeps a recovery copy in your browser profile / app data.

## 📄 License

MIT — see `package.json`. Microsoft, Publisher, Word, and Office are trademarks of the Microsoft group; Open Publisher is an independent project and is not affiliated with Microsoft.
