// src/queue/queueFactory.js
// BullMQ queue factory and helpers (ESM)

/**
 * queueFactory
 * - Centralized creation of BullMQ Queues, Workers, and QueueSchedulers
 * - Exposes helper to create overlay/commentary queues with sane defaults
 * - Accepts Redis connection via env REDIS_URL or explicit config
 *
 * Note: This is a skeleton focusing on structure. Install dependencies:
 *  npm install bullmq ioredis
 */

import { Queue, Worker, QueueScheduler } from 'bullmq';
import IORedis from 'ioredis';
import { URL } from 'url';

let _connection = null;
const _queues = new Map();
const _schedulers = new Map();

function parseRedisUrl(redisUrl) {
  if (!redisUrl) return null;
  const u = new URL(redisUrl);
  const opts = {
    host: u.hostname,
    port: Number(u.port || 6379),
    username: u.username || undefined,
    password: u.password || undefined,
  };
  return opts;
}

export function getConnection(redisUrl) {
  if (_connection) return _connection;
  const url = redisUrl || process.env.REDIS_URL || 'redis://127.0.0.1:6379';
  const opts = parseRedisUrl(url);
  _connection = new IORedis(opts);
  return _connection;
}

/**
 * Create or get a Queue with default settings
 * name: string queue name
 * opts: { connection } optional
 */
export function getOrCreateQueue(name, opts = {}) {
  if (_queues.has(name)) return _queues.get(name);
  const connection = opts.connection || getConnection();
  const queue = new Queue(name, { connection });
  _queues.set(name, queue);
  return queue;
}

/**
 * Create a QueueScheduler for a queue (necessary for retries/delayed jobs)
 */
export function createQueueScheduler(name, opts = {}) {
  if (_schedulers.has(name)) return _schedulers.get(name);
  const connection = opts.connection || getConnection();
  const scheduler = new QueueScheduler(name, { connection });
  _schedulers.set(name, scheduler);
  return scheduler;
}

/**
 * Create a Worker for a queue with a process function and options
 * processFn(job) => Promise
 * options: { concurrency, connection, lockDuration }
 */
export function createWorker(name, processFn, options = {}) {
  const connection = options.connection || getConnection();
  // Ensure scheduler exists
  createQueueScheduler(name, { connection });

  const worker = new Worker(
    name,
    async (job) => {
      // Provide a default wrapper for logging / timeout handling
      const start = Date.now();
      try {
        const result = await processFn(job);
        const elapsed = Date.now() - start;
        // optional metrics hook can be called here
        return result;
      } catch (err) {
        // let BullMQ handle retries based on job options
        throw err;
      }
    },
    {
      connection,
      concurrency: options.concurrency || 2,
      lockDuration: options.lockDuration || 60000,
    },
  );

  // Attach common event handlers for observability
  worker.on('completed', (job) => {
    // stub: integrate with metrics/telemetry
    // console.log(`job ${job.id} completed`);
  });
  worker.on('failed', (job, err) => {
    // stub: metrics & logging
    console.error(`job ${job.id} failed`, err);
  });
  worker.on('error', (err) => {
    console.error('worker error', err);
  });

  return worker;
}

/**
 * Convenience for creating named queues used in the content layer
 */
export function createContentQueues(connection) {
  const conn = connection || getConnection();
  const overlayQueue = getOrCreateQueue('overlay:jobs', { connection: conn });
  const commentaryQueue = getOrCreateQueue('commentary:jobs', { connection: conn });
  // create schedulers for both
  createQueueScheduler('overlay:jobs', { connection: conn });
  createQueueScheduler('commentary:jobs', { connection: conn });
  return { overlayQueue, commentaryQueue };
}

export default {
  getConnection,
  getOrCreateQueue,
  createQueueScheduler,
  createWorker,
  createContentQueues,
};
