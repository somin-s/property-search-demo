// Response cache for the co-pilot.
//
// Every entry is genuine model output — produced by running the question through
// the live /api/chat endpoint ahead of time (see scripts/warm-chat-cache.mjs).
// Nothing here is hand-written. On a cache miss the request falls through to
// live generation, so off-script questions still work.
//
// Why: Ollama runs on CPU in this demo, so first-token latency is several
// seconds. Caching common queries is a normal product optimisation and removes
// that wait for the questions a presenter asks repeatedly.

import cacheData from '@/data/chat-cache.json'
import type { CoPilotProfile, JourneyStage } from '@/lib/utils/types'

export interface CacheEntry {
  /** Raw assistant text, markers included, exactly as the model produced it. */
  raw: string
  /** ISO timestamp of when this was generated. */
  generatedAt: string
  /** Model that produced it. */
  model: string
}

export type ChatCache = Record<string, CacheEntry>

/**
 * Normalise a question into a stable lookup key.
 * Case, punctuation and spacing vary between runs; meaning does not.
 */
function normaliseQuestion(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9$\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Build the cache key. Stage and buyer type are part of the key because the
 * system prompt branches on them — the same question legitimately has different
 * answers for an investor and a first-home buyer, and serving one for the other
 * would misrepresent the model.
 */
export function buildCacheKey(
  question: string,
  stage: JourneyStage,
  buyerType?: CoPilotProfile['buyerType'],
  /**
   * The user's previous question. Follow-ups like "Tell me more" mean nothing on
   * their own — the answer depends entirely on what was being discussed — so the
   * preceding question is part of the key. Omitted for opening questions.
   */
  contextQuestion?: string
): string {
  const base = `${normaliseQuestion(question)}::${stage}::${buyerType ?? 'none'}`
  return contextQuestion
    ? `${base}::after:${normaliseQuestion(contextQuestion).slice(0, 60)}`
    : base
}

/**
 * Bundled cache (not read from disk) so Cloudflare Workers can serve warmed
 * answers without a filesystem or a live LLM.
 */
export async function loadCache(): Promise<ChatCache> {
  return cacheData as ChatCache
}

export async function lookupCached(
  question: string,
  stage: JourneyStage,
  buyerType?: CoPilotProfile['buyerType'],
  contextQuestion?: string
): Promise<CacheEntry | null> {
  const cache = await loadCache()
  // A context-specific entry is the better answer when one exists; fall back to
  // the standalone entry for questions that stand on their own.
  if (contextQuestion) {
    const contextual = cache[buildCacheKey(question, stage, buyerType, contextQuestion)]
    if (contextual) return contextual
  }
  return cache[buildCacheKey(question, stage, buyerType)] ?? null
}

/**
 * Replay cached text as a token stream.
 *
 * The client renders progressively and parses inline markers as they arrive, so
 * cached replies are emitted in chunks rather than as one blob — same code path,
 * same rendering, just without the generation wait.
 */
export function replayAsStream(raw: string, chunkSize = 12, delayMs = 10): ReadableStream<string> {
  let cursor = 0
  return new ReadableStream<string>({
    async pull(controller) {
      if (cursor >= raw.length) {
        controller.close()
        return
      }
      const chunk = raw.slice(cursor, cursor + chunkSize)
      cursor += chunkSize
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs))
      }
      controller.enqueue(chunk)
    },
  })
}
