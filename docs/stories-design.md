# Stories: design

Status: agreed, not yet built.

## Goal

Give cards a use beyond collecting. Owning the right cards unlocks a story you play through, which teaches the myth and gives a reason to keep collecting after the story unlocks.

## Decisions

### Unlocking
- Each story has **core cards** (all required to unlock) and **supporting cards** (optional; they add choices, scenes and endings).
- A card can count toward several stories.
- Cards are never consumed by using them in a story.

### Gameplay
- Mostly linear, with occasional choices. The myth's outcome is fixed; choices change flavor, unlock lore and select the ending variant.
- No fail states or dead ends.
- A choice that needs a card you don't own is **shown greyed out** ("Requires Aegis" plus the card silhouette), not hidden.
- Stories can be replayed from the start. The story shows an endings tracker ("2 of 3 endings found").
- Finishing a story earns a completion stamp. No other rewards in v1.

### Content
- Perseus & Medusa is the only story in v1: 12-15 scenes, 5-7 minutes, 3 endings.
- Core cards: Perseus, Medusa, Sandals.
- Supporting cards: Athena, Hermes, Aegis, Pegasus, Poseidon, Zeus.
- Endings:
  1. **The Hero's Return**: core cards only. Perseus looks away and strikes blind.
  2. **Gifts of the Gods**: needs Athena or Hermes, plus Aegis.
  3. **Born of Blood**: needs Pegasus. Coda with Pegasus and Poseidon's sea monster.
- Each scene has an optional collapsible **Lore** note. It names its ancient sources (Apollodorus, Ovid's *Metamorphoses*, Hesiod) and flags where versions disagree. For example: the Aegis card stands in for Athena's polished shield, and Pegasus carrying Perseus is a later tradition (the oldest sources use the winged sandals).
- Narration voice: warm, short paragraphs, second person at choices, no jokes at the myth's expense. The author reviews text for tone and accuracy before it ships.

### Presentation
- A scene shows narration text, the relevant cards as the illustration (existing SVG card art; unowned cards as locked silhouettes), choices below, and the Lore note below that.
- Plain fade transitions; respect reduced-motion.
- Locked stories show as a teaser: title, one-line premise, "2 of 3 core cards" and silhouettes of the missing cards. Tapping a missing card opens its collection entry.

### Navigation
- New top-level **Stories** link in the header. No badge on it.
- Routes: `#stories` (list) and `#story/perseus` (playthrough).
- The list shows "Continue" for a story in progress and a "New" mark on a story unlocked since the last visit.
- When a pack reveal unlocks a story, the pack summary shows a one-time banner ("Story unlocked: Perseus & Medusa") linking to the Stories page.

### Data and saving
- Each story is a typed TypeScript file under `src/data/stories/`, like `src/data/olympus.ts`. It holds scenes (text, optional lore, cards on stage, choices with `next` and an optional required card).
- Per story, the save stores: completed, endings seen, current scene (for resume). No choice log.
- The save validation in `cards.ts` must be extended; saves without story data load as "nothing started".

### Out of scope for v1
- More stories (the engine is generic, so adding one means adding a data file).
- Rewards that affect packs or treatments.
- WebMCP agent tools for stories.

## Testing
- Unit tests over each story's data: every `next` points to a real scene, every card id exists in the set, no unreachable scenes, every ending reachable, every locked choice names a real card.
- Playing the full story in the browser is a manual check.
- Existing tests in `src/cards.test.ts` stay as they are.

## Left to the implementer
Exact scene text, CSS and mobile layout.
