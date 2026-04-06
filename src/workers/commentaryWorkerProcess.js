// src/workers/commentaryWorkerProcess.js
// ESM worker process for commentary jobs using BullMQ

/**
 * Responsibilities:
 * - Consume jobs from commentary:jobs queue
 * - Call AIClient.generateCommentary()
 * - Optionally generate TTS via AIClient.generateTts
 * - Store text/audio assets in AssetStore
 * - Emit content events and persist audit entries
 * - Support retries/backoff/timeout and concurrency
 */

import { createWorker } from "../queue/queueFactory.js";

export function startCommentaryWorker({
  connection,
  aiClient,
  assetStore,
  contentAuditStore,
  logger = console,
  concurrency = 1,
  lockDuration = 120000,
} = {}) {
  const queueName = "commentary:jobs";

  const processFn = async (job) => {
    const { id, data } = job;
    logger.info({ jobId: id }, "commentary job started");

    // data expected: { symbol, market, context, promptTemplate, tts }
    const symbol = data.symbol;
    const market = data.market;

    // Build a prompt key and prompt text (business logic left to implement)
    const promptKey = `c:${symbol}:${market}:${data.promptTemplate || "default"}`;
    const promptText =
      data.prompt || `Generate short commentary for ${symbol} in ${market}`;

    // Call LLM with caching
    let commentary = null;
    try {
      commentary = await aiClient.generateCommentary(promptKey, promptText, {
        maxTokens: data.maxTokens || 120,
      });
      logger.info({ jobId: id, promptKey }, "generated commentary");
    } catch (e) {
      logger.error({ err: e, jobId: id }, "LLM generation failed");
      throw e; // allow retry/backoff
    }

    // Optionally generate TTS and store
    let ttsMeta = null;
    if (data.tts) {
      try {
        const audioBuffer = await aiClient.generateTts(commentary.text, {
          voice: data.voice || "default",
        });
        ttsMeta = await assetStore.storeBuffer(audioBuffer, {
          contentType: "audio/mpeg",
          keyPrefix: "tts",
        });
        logger.info({ jobId: id, ttsMeta }, "TTS stored");
      } catch (e) {
        logger.error({ err: e, jobId: id }, "TTS generation/storage failed");
        // don't necessarily fail entire job - choose policy. Here we rethrow to let retry
        throw e;
      }
    }

    // Store commentary text meta (could be in assetStore or audit DB)
    try {
      const textMeta = {
        text: commentary.text,
        createdAt: new Date().toISOString(),
      };
      await contentAuditStore.saveCommentary({
        symbol,
        market,
        textMeta,
        ttsMeta,
      });
    } catch (e) {
      logger.warn({ err: e }, "failed to persist commentary audit");
    }

    // Emit content event (pub/sub) or notify content engine
    try {
      if (typeof aiClient.publishContentEvent === "function") {
        await aiClient.publishContentEvent({
          type: "commentary:ready",
          symbol,
          market,
          commentary,
          ttsMeta,
        });
      }
    } catch (e) {
      logger.debug({ e }, "failed to publish commentary ready event");
    }

    return { ok: true, commentary, ttsMeta };
  };

  const worker = createWorker(queueName, processFn, {
    connection,
    concurrency,
    lockDuration,
  });

  worker.on("completed", (job) =>
    logger.info({ jobId: job.id }, "commentary job completed"),
  );
  worker.on("failed", (job, err) =>
    logger.error({ jobId: job.id, err }, "commentary job failed"),
  );

  return worker;
}

export default { startCommentaryWorker };
