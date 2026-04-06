# Content Automation Layer - Architecture Diagram

This document provides an overview of the Content Automation Layer (CAL) dataflow and component interactions.

```
Market Data (ticks/candles)
        |
        | -> market:candles:{tf} (Redis Streams)
        v
   [ RuleEngine ] (consumers)
        | publishes -> alerts (Redis Stream)
        v
   [ ContentEngine ] (orchestrator)
        |   \-- checks operator overrides (Redis hashes)
        |   \-- applies policies (cooldowns, rate-limits)
        |
   enqueue jobs -> overlay:jobs (Redis stream / BullMQ)  ---> [ OverlayWorker(s) ] --- renders via SvgRenderer / Puppeteer ---> AssetStore (S3/MinIO)
        |
        \-> commentary:jobs (Redis stream / BullMQ) ---> [ CommentaryWorker(s) ] --- calls LLM (AIClient) -> caches results in Redis -> TTS (optional) -> AssetStore

   Once assets are ready (overlay or audio) -> ContentEngine or Worker issues SceneCommand
     -> SceneCommand is placed on cluster:commands:{instanceId} (existing ClusterManager command queues)
     -> Target Node consumes command, downloads asset, applies overlay to FFmpeg pipeline

Operator UI (mobile) <-> Operator API
     - Can set overrides: overrides:markets (hash), overrides:nodes
     - Can preview assets (signed URL from AssetStore)
     - Can force scene changes via /api/cluster endpoints

Telemetry & Audit:
 - content:events (pub/sub) broadcasts lifecycle events to operator UI
 - content:audit (Redis Stream) records automation actions, prompts, LLM outputs
 - Metrics exported via Prometheus (job durations, queue depth)
```

This diagram emphasises the streaming, event-driven nature of the Content Automation Layer and its integration with the existing cluster orchestration and BroadcastManager.

Key Redis artifacts:
- Streams: market:candles:{tf}, alerts, overlay:jobs, commentary:jobs, content:audit
- Pub/Sub: content:events
- Hashes/Sets: overrides:markets, overrides:nodes, node registry already in cluster
- Command lists: cluster:commands:{instanceId} (existing)

Operational notes:
- Use consumer groups to scale ruleEngine and workers horizontally.
- Use BullMQ where you need advanced retry/backoff, delayed jobs and rate limiting (LLM calls).
- Keep LLM calls rate-limited and cached.
- Ensure leader-only orchestration for scene/apply commands through ClusterManager.

```