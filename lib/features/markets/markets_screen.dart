// lib/features/markets/markets_screen.dart

markets_screen.dart

Create file


import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'markets_controller.dart';
import '../../shared/widgets/rounded_card.dart';
import '../../shared/widgets/section_header.dart';

class MarketsScreen extends ConsumerWidget {
  const MarketsScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(marketsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Markets')),
      body: async.when(
        data: (markets) => ListView.separated(
          padding: const EdgeInsets.all(12),
          itemCount: markets.length,
          separatorBuilder: (_, __) => const SizedBox(height: 8),
          itemBuilder: (context, index) {
            final m = markets[index];
            return RoundedCard(
              child: ListTile(
                title: Text(m.name),
                subtitle: Text(m.type),
                trailing: Switch(
                  value: m.enabled,
                  onChanged: (v) => ref.read(marketsProvider.notifier).toggleMarket(m.id, v),
                ),
              ),
            );
          },
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, st) => Center(child: Text('Error loading markets: $e')),
      ),
    );
  }
}