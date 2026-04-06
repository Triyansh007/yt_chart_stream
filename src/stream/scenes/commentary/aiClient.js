// src/stream/scenes/commentary/aiClient.js
// ESM skeleton for AI client and commentary orchestration

/**
 * AIClient
 * - Adapter for LLM providers (OpenAI, Anthropic, others)
 * - Provides generateCommentary(context, template) which returns short text
 * - Implements Redis caching for repeated prompts to avoid duplicate calls
 * - Optional TTS generation (generateTTS)
 * - Provides enqueueCommentaryJob for ContentEngine to schedule
 */

export default class AIClient {
  /**
   * @param {Object} deps
   * @param {import('redis').RedisClientType} deps.redis
   * @param {object} deps.provider - low-level LLM provider adapter (injected)
   * @param {number} deps.cacheTTL - seconds for caching LLM outputs
   * @param {object} deps.logger
   */
  constructor({ redis, provider = null, cacheTTL = 3600, logger = console } = {}) {
    if (!redis) throw new Error('redis client required');
    this.redis = redis;
    this.provider = provider; // provider should implement generate(prompt, options)
    this.cacheTTL = cacheTTL;
    this.logger = logger;

    this.commentaryQueueKey = 'commentary:jobs';
  }

  /**
   * Enqueue a commentary job into commentary:jobs
   * Job will be processed by commentaryWorker which calls generateCommentary
   */
  async enqueueCommentaryJob(jobPayload) {
    const jobId = `commentary:${Date.now()}:${Math.random().toString(36).slice(2,8)}`;
    const job = Object.assign({ jobId, createdAt: new Date().toISOString() }, jobPayload);
    const flattened = [];
    for (const [k, v] of Object.entries(job)) {
      flattened.push(k, typeof v === 'string' ? v : JSON.stringify(v));
    }
    try {
      await this.redis.xAdd(this.commentaryQueueKey, '*', flattened);
      this.logger.info({ jobId }, 'enqueued commentary job');
      return jobId;
    } catch (e) {
      this.logger.error({ e }, 'failed to enqueue commentary job');
      throw e;
    }
  }

  /**
   * Generate commentary text using LLM provider with caching
   * @param {string} promptKey - cache key derived from prompt contents
   * @param {string} prompt - prompt text
   * @param {object} options
   */
  async generateCommentary(promptKey, prompt, options = {}) {
    // Check cache
    const cacheKey = `ai:commentary:${promptKey}`;
    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        this.logger.debug({ promptKey }, 'commentary cache hit');
        return JSON.parse(cached);
      }
    } catch (e) {
      this.logger.debug({ e }, 'cache read failed');
    }

    // Call provider
    if (!this.provider || typeof this.provider.generate !== 'function') {
      this.logger.warn('LLM provider not configured');
      return { text: `Auto commentary (preview): ${prompt.slice(0, 120)}` };
    }

    // provider.generate should return { text }
    let result;
    try {
      result = await this.provider.generate(prompt, options);
    } catch (e) {
      this.logger.error({ e }, 'LLM generate failed');
      throw e;
    }

    // Cache result
    try {
      await this.redis.set(cacheKey, JSON.stringify(result), { EX: this.cacheTTL });
    } catch (e) {
      this.logger.debug({ e }, 'cache set failed');
    }

    return result;
  }

  /**
   * Optional: generate TTS audio from text
   * - This is a stub. Integration with cloud TTS (Google, AWS Polly) should be placed here
   */
  async generateTts(text, options = {}) {
    // Implement provider.tts(text) if supported
    this.logger.info('generateTts called (stub)');
    return null;
  }
}
