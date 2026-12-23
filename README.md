# Mythos

A Greek mythology card collector with two 36-card sets, Age of Olympus and The Trojan War. Open five-card packs, discover gods, heroes, creatures, relics and places, and earn cosmetic frame Treatments for duplicates. Own a myth's core cards to unlock its story, a short choice-driven retelling where other cards you own open extra choices and endings. Static site: no backend, accounts or currency. Progress is saved in the browser.

Built with TypeScript and Vite.

## Getting started

Needs Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev        # http://localhost:3000, reloads on save
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with live reload |
| `npm run build` | Type-check, then build the site into `dist/` |
| `npm run preview` | Serve the built `dist/` at http://localhost:4173 |
| `npm test` | Run the unit tests |
| `npm run typecheck` | Type-check only |

To host it, run `npm run build` and publish the `dist/` folder. Asset paths are relative, so it works from any folder or subpath.

## Project layout

```text
index.html             Page shell (header, footer, dialogs)
src/
  main.ts              Entry point: wires up events, settings and odds dialogs
  router.ts            Hash routing, home and packs screens
  pack.ts              Pack opening: animation, reveals, card stack, recap
  collection.ts        Collection grid, filters and card detail dialog
  cards.ts             Game rules: pull odds, treatments, copies, save validation
  stories.ts           Story unlock rules and saved-progress validation
  story-view.ts        Stories list and story playthrough screens
  data/olympus.ts      Card data for the Age of Olympus set
  data/troy.ts         Card data for The Trojan War set
  data/stories/        One typed file per story (see docs/stories-design.md)
  card-view.ts         Card rendering
  symbols.ts           SVG card illustrations
  symbols-troy.ts      SVG card illustrations for The Trojan War
  store.ts             Save state and localStorage
  agent-tools.ts       Optional WebMCP tools for browser AI agents
  dialogs.ts, dom.ts   Small DOM helpers
  types.ts             Shared types
  style.css            Styles and animations
  cards.test.ts        Unit tests for the game rules and card data
```

### Adding cards

Add an entry to `src/data/olympus.ts`. Category, rarity, symbol and palette are checked by TypeScript, so a typo fails the build. A card's collector number comes from its position in the list, so add new cards at the end to keep existing numbers stable. Custom artwork goes in `cardArt` in `src/symbols.ts`, keyed by card id; without it, the card uses its `symbol`.

## Design notes

Treatment is separate from immutable rarity: Standard at 1 copy, then Adorned, Gilded and Divine at copy counts that depend on rarity (Common 15 / 30 / 50 down to Legendary 3 / 6 / 10; see `TREATMENT_COPIES`). Cards show rarity icons without written rarity or Treatment labels; detail views explain both. Pack faces keep the Standard treatment, and the collection displays the earned treatment.

Progress uses the existing browser localStorage key pantheon.collection.v1. The version 2 schema keeps owned copy counts and a resumable five-card pack. Legacy version 1 counts are preserved, earned treatments are derived using the new thresholds, and old pack results are normalized to current treatment unlocks.

No accounts, currencies, combat or cloud saves. Reset uses a two-step confirmation.

Pack opening hides app navigation until completion. Compact screens reveal a physical stack in order; revealed cards discard to the right and Reveal all runs the remaining cards automatically. At laptop widths, pull feedback and controls sit beside the stack; phones keep a vertical layout. Cards are tapped to reveal and continue at every stack width, without separate Reveal or Next buttons. The stack itself is centered in the viewport. Phones place reserved pull feedback above the stack and controls below it; short screens scroll a minimum-height opening stage so nothing overlaps. Fixed stack, feedback, and action slots keep cards and controls still during reveals and discards; the action slot remains reserved after completion. The last reveal proceeds automatically to the recap after a short viewing pause, allowing legendary effects to finish; no summary button is needed. The pack view uses only its status row, cards, useful pull feedback, and actions. A separate recap restores navigation and uses three cards above two on medium screens. The pending pack remains resumable across reloads.
