// lib/repositories/stream_repository.dart

import '../data/models/stream_status.dart';

abstract class StreamRepository {
  Future<StreamStatus> fetchStatus();
  Future<StreamStatus> startStream({bool dryRun});
  Future<StreamStatus> stopStream();
  Future<StreamStatus> toggleDryRun(bool enable);
}