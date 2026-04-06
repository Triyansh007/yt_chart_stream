// lib/features/stream_control/stream_control_screen.dart

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'stream_controller.dart';
import '../../shared/widgets/rounded_card.dart';
import '../../shared/widgets/toggle_control.dart';
import '../../shared/widgets/section_header.dart';

class StreamControlScreen extends ConsumerWidget {
  const StreamControlScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final streamAsync = ref.watch(streamControllerProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Stream Control')),
      body: streamAsync.when(
        data: (s) => Padding(
          padding: const EdgeInsets.all(12.0),
          child: Column(
            children: [
              const SectionHeader(title: 'Live Controls'),
              RoundedCard(
                child: Column(
                  children: [
                    ListTile(
                      title: Text(s.live ? 'Live' : 'Stopped'),
                      subtitle: Text(s.message),
                      trailing: ElevatedButton(
                        onPressed: () {
                          if (s.live) {
                            ref.read(streamControllerProvider.notifier).stop();
                          } else {
                            ref.read(streamControllerProvider.notifier).start(dryRun: s.dryRun);
                          }
                        },
                        child: Text(s.live ? 'Stop' : 'Start'),
                      ),
                    ),
                    const SizedBox(height: 8),
                    ToggleControl(
                      label: 'Dry Run',
                      value: s.dryRun,
                      onChanged: (v) => ref.read(streamControllerProvider.notifier).toggleDryRun(v),
                    ),
                    const SizedBox(height: 8),
                    Wrap(spacing: 8, children: [
                      ElevatedButton(onPressed: () {}, child: const Text('Rotate Layout')),
                      OutlinedButton(onPressed: () {}, child: const Text('Snapshot')),
                    ]),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              const SectionHeader(title: 'Health & Telemetry'),
              RoundedCard(
                child: ListTile(
                  leading: Icon(
                    s.live ? Icons.check_circle : Icons.error,
                    color: s.live ? Colors.green : Colors.red,
                    size: 36,
                  ),
                  title: Text('Health: ${s.health.name.toUpperCase()}'),
                  subtitle: Text('Last status: ${s.message}'),
                ),
              ),
            ],
          ),
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, st) => Center(child: Text('Error: $e')),
      ),
    );
  }
}