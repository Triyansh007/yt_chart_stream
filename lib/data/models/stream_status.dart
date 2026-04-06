// lib/data/models/stream_status.dart

enum StreamHealth { offline, healthy, warning, critical }

class StreamStatus {
  final bool live;
  final bool dryRun;
  final StreamHealth health;
  final String message;

  StreamStatus({
    required this.live,
    required this.dryRun,
    required this.health,
    required this.message,
  });

  factory StreamStatus.offline() => StreamStatus(live: false, dryRun: false, health: StreamHealth.offline, message: 'Offline');

  StreamStatus copyWith({bool? live, bool? dryRun, StreamHealth? health, String? message}) {
    return StreamStatus(
      live: live ?? this.live,
      dryRun: dryRun ?? this.dryRun,
      health: health ?? this.health,
      message: message ?? this.message,
    );
  }
}