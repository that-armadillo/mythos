# Mythos

Static card-collector game: TypeScript + Vite, no backend, save in localStorage (`pantheon.collection.v1`). Two sets of 36 cards (Age of Olympus, The Trojan War) with pack opening, a collection, and card-gated Stories.

## Commands
- `npm run dev` (port 3000) / `npm run preview` (4173). Start servers with `preview_start`, not Bash.
- Before every commit: `npx vitest run` and `npx tsc --noEmit`.

## Where things live
- `src/data/olympus.ts`, `src/data/troy.ts`: cards (each has `rarity`). A character can return in a later set with a new id (`achilles-troy`) and subtitle; use `cardLabel` wherever a name shows without its subtitle. Art is keyed by card id in `src/symbols.ts` and `src/symbols-troy.ts`. `src/cards.ts` `setDefs` is the set registry: add a set by importing its data and appending an entry (ids unique across sets). `cards`, `sets`, `setSize`, `setName` derive from it. Card backs read name, volume and ink colour from the entry, and carry a `set-<id>` class for set-specific CSS. `makePack(random, setId)` draws from one set (default: the `latest` one); pack size is global (every set is the same size). `weights` and stories are still global, not per set.
- `src/cards.ts` `weights`: pack odds, must sum to 100. If changed, update the roll-band cases in `src/cards.test.ts`. The odds dialog (`src/main.ts`) is generated from `weights`.
- `src/data/stories/*.ts` + `src/stories.ts` (`stories` array): story data and logic. `src/story-view.ts`: UI. Types in `src/types.ts`.
- `src/quests.ts` (daily quest, local-midnight rollover, `QUEST_REWARD`), `src/history.ts` (last 20 finished packs, recorded on the final reveal), `src/showcase.ts` (up to 5 pinned cards on Home). Each has a `clean*` validator called from `cleanSave`; a new save field needs one too, plus the empty-save case in `src/cards.test.ts`.
- `src/style.css`, `index.html`: minified onto very long lines. Grep, read around the line, and append new rules at the end rather than rewriting.

## Adding a story
Copy the shape of `src/data/stories/theseus.ts` and add it to `stories`. `src/stories.test.ts` runs on every story and enforces:
- all card ids are real; choices gate only on the story's own cards, and a gated card must appear in that scene's `cards`
- every scene has either choices or an `ending`; every choice links to a real scene
- every ending is reachable with the core cards plus its `needs`; the story can be finished with core only; all scenes are reachable with every card
- Core = 3 cards to unlock. Mix rarities so some stories unlock early. Put real sources in `lore`, and say when a scene is the game's own invention.

## Adding a set
1. New `src/data/<set>.ts` with the cards (order = collector number, ids unique across sets).
2. Append an entry to `setDefs` in `src/cards.ts`: `id`, `name`, `volume`, `backInk`, `seal` (pack emblem), `culture` (shown as a badge on card detail), `blurb`, `data`; move `latest: true` to the newest set.
3. Optional: CSS under `.card-back.set-<id>` and `.pack-display.set-<id>` for a different card back and pack foil. Stories and odds stay global.
4. Themed packs cover every set, and skip themes with fewer than `PACK_SIZE` cards.

## Rules
- Rarity tiers: each tier smaller than the one below (Legendary 3, Epic 5, Rare 8, Uncommon 8, Common 12). Odds Common 42 / Uncommon 30 / Rare 17 / Epic 8 / Legendary 3. Lore and rarity calls are the user's, so ask before changing them.
- Pity system is deferred until the base odds feel right.
- One branch + PR per change, merge once GitHub shows no conflicts. Commits on main are blocked by a global hook, small copy tweaks included.
- macOS: `sed -i ''`.

## Testing in the browser
- Seed a save with `localStorage.setItem('pantheon.collection.v1', JSON.stringify({version:2, owned:{<cardId>:1}, pack:null, stories:{}}))`, then reload.
- Synthetic pointer events make `setPointerCapture` throw; real ones do not.
- Untested: touch drag, wide-layout mouse drag, keyboard Enter/Space on the pack strip, resizing mid-opening (`compactPack`).

## Roadmap
Per-set packs/odds/stories (when a second set exists), save export/import + migration, collection search/sort/missing view, more tests (pack, treatment, story unlock), deploy (Vercel).
