# Mythos project export

Complete source and ready-to-serve website files from the current Mythos project.

## Open in another app

Unzip the download and open the `mythos` folder as the project root. This is plain HTML, CSS, and JavaScript with ES modules; it does not require React, Vite, a backend, or npm dependencies.

With Node.js 20 or newer installed, run:

```sh
npm run dev
```

Open http://127.0.0.1:3000. No `npm install` is needed. Stop the server with Ctrl+C. Do not open `dist/index.html` directly with a file URL: JavaScript modules need an HTTP server.

After editing source files, regenerate the versioned assets:

```sh
npm run build
```

`npm run dev` also prepares the assets before starting the server. `npm run preview` serves the prepared website on port 4173.

## Upload manually to GitHub

Create your repository, choose **Add file → Upload files**, and upload the contents of the extracted `mythos` folder at the repository root. Keep the `dist` and `tools` subfolders intact. The repository root should contain `README.md`, `package.json`, and `prepare-assets.mjs`, rather than an extra nested `mythos` folder.

Files beginning with a dot may be hidden by your file picker. Include `.gitignore` if supported. `.openai/hosting.json` is optional for GitHub or another host; it only preserves the existing Sites project reference. It is not a credential. Do not reuse its project ID to create an unrelated Sites project.

GitHub stores the source; uploading it does not automatically publish a website. To host this project, use `dist` as the publish directory, with `npm run build` as the build command when needed. For a host that expects `index.html` at the upload root, use the separate `mythos-static-site` ZIP.

## File structure

```text
mythos/
├── README.md
├── package.json
├── .gitignore
├── .openai/
│   └── hosting.json          Existing Sites project reference
├── prepare-assets.mjs       Generates versioned assets
├── tools/
│   └── serve.mjs            Dependency-free local preview server
└── dist/
    ├── index.html           Website entry point
    ├── app.js               Application and pack-opening logic
    ├── cards.mjs            Card data, rarity odds, and treatments
    ├── card-view.mjs        Shared card rendering
    ├── symbols.mjs          SVG illustrations
    ├── style.css            Styles and animations
    └── *.<hash>.*           Generated copies used by index.html
```

Edit the stable filenames, then run `npm run build`. Do not edit the generated files with hashes in their names. Source files live in `dist` in this existing buildless project; there is no missing `src` folder.

## What is included

This export contains source code, all SVG illustrations, styles, generated assets, and the Sites hosting reference. It contains no Git history, repository credentials, local runtime files, screenshots, or temporary QA fixtures. The added package scripts and preview server are export conveniences; the deployed game is unchanged.

Collections are saved in browser localStorage, not in project files. Moving the website to a different origin will start with a separate collection. Fonts are requested from Google Fonts; the app has fallback fonts if unavailable. The game's `pantheon.collection.v1` storage key remains unchanged for compatibility.

Source snapshot: `f14eafc91d0a3729f5e0c0fdcb2f15f2ad5e7c98` (exported 2026-10-12).

## Existing project notes

### Mythos · Age of Olympus
A static 36-card mythology collector. Serve dist/ over HTTP. No backend. Run `node prepare-assets.mjs` after edits and before preview or publication.

Card data, pull odds and tunable Treatment thresholds are in dist/cards.mjs. The shared card renderer is in dist/card-view.mjs, symbols in dist/symbols.mjs, collecting UI and local save adapter in dist/app.js, and styles in dist/style.css.

Treatment is separate from immutable rarity: Standard at 1 copy, Adorned at 15, Gilded at 30, Divine at 50. Cards show rarity icons without written rarity or Treatment labels; detail views explain both. Pack faces keep the Standard treatment, and the collection displays the earned treatment.

Progress uses the existing browser localStorage key pantheon.collection.v1. The version 2 schema keeps owned copy counts and a resumable five-card pack. Legacy version 1 counts are preserved, earned treatments are derived using the new thresholds, and old pack results are normalized to current treatment unlocks.

No accounts, currencies, combat or cloud saves. Reset uses a two-step confirmation.

Publication uses content-versioned assets so the entry module, its dependencies and styles load together. Source modules retain their stable authoring filenames.

Pack opening hides app navigation until completion. Compact screens reveal a physical stack in order; revealed cards discard to the right and Reveal all runs the remaining cards automatically. At laptop widths, pull feedback and controls sit beside the stack; phones keep a vertical layout. Cards are tapped to reveal and continue at every stack width, without separate Reveal or Next buttons. The stack itself is centered in the viewport. Phones place reserved pull feedback above the stack and controls below it; short screens scroll a minimum-height opening stage so nothing overlaps. Fixed stack, feedback, and action slots keep cards and controls still during reveals and discards; the action slot remains reserved after completion. The last reveal proceeds automatically to the recap after a short viewing pause, allowing legendary effects to finish; no summary button is needed. The pack view uses only its status row, cards, useful pull feedback, and actions. A separate recap restores navigation and uses three cards above two on medium screens. The pending pack remains resumable across reloads.
