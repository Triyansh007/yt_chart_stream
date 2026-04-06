//lib/features/dashboard/dashboard_screen.dart

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../shared/widgets/rounded_card.dart';
import '../../shared/widgets/status_chip.dart';
import '../../shared/widgets/section_header.dart';
import '../../shared/widgets/bottom_nav.dart';
import 'dashboard_controller.dart';
import '../stream_control/stream_control_screen.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashboardAsync = ref.watch(dashboardProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Operator Console'),
        actions: const [StatusChip()],
      ),
      bottomNavigationBar: const BottomNavBar(),
      body: dashboardAsync.when(
        data: (dashboard) {
          final s = dashboard.streamStatus;
          return SingleChildScrollView(
            padding: const EdgeInsets.all(12),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const SectionHeader(title: 'Stream Status'),
              RoundedCard(
                child: ListTile(
                  title: Text(s.live ? (s.dryRun ? 'Dry Run' : 'Live') : 'Offline', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  subtitle: Text(s.message),
                  trailing: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      ElevatedButton(
                        onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const StreamControlScreen())),
                        child: const Text('Open Controls'),
                      ),
                      const SizedBox(height: 6),
                      s.live ? const Icon(Icons.wifi, color: Colors.green) : const Icon(Icons.wifi_off, color: Colors.red),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              const SectionHeader(title: 'Market Selection'),
              RoundedCard(
                child: Column(children: [
                  for (final m in dashboard.markets)
                    ListTile(
                      title: Text(m.name),
                      subtitle: Text(m.type.toUpperCase()),
                      trailing: Switch(
                        value: m.enabled,
                        onChanged: (_) {
                          // local toggle demo: refresh dashboard after toggling via repository in real code
                        },
                      ),
                    ),
                ]),
              ),
              const SizedBox(height: 12),
              const SectionHeader(title: 'Layout Presets'),
              Row(
                children: dashboard.layouts.take(3).map((layout) {
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: RoundedCard(
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(children: [
                            Text(layout.name, style: const TextStyle(fontWeight: FontWeight.bold)),
                            const SizedBox(height: 6),
                            Text(layout.description, style: const TextStyle(color: Colors.white70)),
                            const SizedBox(height: 10),
                            ElevatedButton(onPressed: () {}, child: const Text('Apply')),
                          ]),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 12),
              const SectionHeader(title: 'Presets'),
              RoundedCard(
                child: Column(children: [
                  for (final p in dashboard.presets)
                    ListTile(
                      leading: const Icon(Icons.save),
                      title: Text(p.name),
                      subtitle: Text(p.notes),
                      trailing: ElevatedButton(onPressed: () {}, child: const Text('Load')),
                    ),
                ]),
              ),
              const SizedBox(height: 24),
            ]),
          );
        },
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, st) => Center(child: Text('Failed to load dashboard: $e')),
      ),
    );
  }
}