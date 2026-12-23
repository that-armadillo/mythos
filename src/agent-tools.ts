// Exposes the game to browser AI agents via the experimental WebMCP API (document.modelContext), when available.
import { cardLabel, cards, PACK_SIZE, treatment } from './cards';
import { autoRevealing, completeTear, opening, packScreen, revealPositions, startPack } from './pack';
import { store } from './store';

interface AgentTool {
  name: string;
  description: string;
  inputSchema?: object;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: unknown) => unknown;
}

declare global {
  interface Document {
    modelContext?: { registerTool?: (tool: AgentTool, options?: { signal?: AbortSignal }) => unknown };
  }
}

function isPositionsInput(input: unknown): input is { positions: number[] } {
  if (!input || typeof input !== 'object') return false;
  const { positions } = input as { positions?: unknown };
  return Array.isArray(positions)
    && positions.length >= 1
    && positions.length <= PACK_SIZE
    && positions.every((i) => Number.isInteger(i) && i >= 0 && i < PACK_SIZE)
    && Object.keys(input).every((k) => k === 'positions');
}

const tools: AgentTool[] = [
  {
    name: 'read_collection',
    description: 'Read discovered card counts and cosmetic Treatments without changing progress.',
    annotations: { readOnlyHint: true },
    execute: () => ({
      discovered: Object.keys(store.save.owned).length,
      total: cards.length,
      cards: cards
        .filter((c) => store.save.owned[c.id])
        .map((c) => ({ id: c.id, name: cardLabel(c), copies: store.save.owned[c.id], treatment: treatment(store.save.owned[c.id], c.rarity) })),
    }),
  },
  {
    name: 'start_pack_opening',
    description: 'Open or resume a five-card pack. Uses the free pack when it is ready, else buys a standard pack. Cards stay face down until revealed.',
    execute: async () => {
      await startPack({ auto: true });
      if (!store.save.pack) throw new Error('No pack was opened: the free pack is not ready and the wallet is too low for a standard pack.');
      return { cards: PACK_SIZE, revealed: store.save.pack.filter((p) => p.result).length };
    },
  },
  {
    name: 'reveal_pack_cards',
    description: 'Reveal selected zero-based positions in the current pack and add those cards to the collection.',
    inputSchema: {
      type: 'object',
      properties: { positions: { type: 'array', items: { type: 'integer', minimum: 0, maximum: PACK_SIZE - 1 }, minItems: 1, maxItems: PACK_SIZE } },
      required: ['positions'],
      additionalProperties: false,
    },
    execute: async (input) => {
      if (!isPositionsInput(input)) throw new Error(`Provide one to ${PACK_SIZE} positions from 0 to ${PACK_SIZE - 1}.`);
      if (autoRevealing) throw new Error('Wait for automatic reveals to finish.');
      if (!store.save.pack) throw new Error('Start a pack first.');
      if (opening) {
        completeTear();
        await opening.done;
      }
      if (!store.save.pack) throw new Error('Start a pack first.');
      location.hash = 'pack';
      packScreen();
      const positions = [...new Set(input.positions)];
      const revealed = revealPositions(positions, false);
      return { revealed: revealed.map((p, j) => ({ position: positions[j], id: p.id, ...p.result })) };
    },
  },
];

export function registerAgentTools(): void {
  const context = document.modelContext;
  if (!context?.registerTool) return;
  const lifecycle = new AbortController();
  for (const t of tools) {
    try {
      const tool = { ...t, inputSchema: t.inputSchema || { type: 'object', properties: {}, additionalProperties: false }, annotations: { readOnlyHint: false, ...t.annotations } };
      Promise.resolve(context.registerTool(tool, { signal: lifecycle.signal })).catch(() => {});
    } catch {
      // Registration is best-effort; the game works without it.
    }
  }
  window.addEventListener('pagehide', () => lifecycle.abort(), { once: true });
}
