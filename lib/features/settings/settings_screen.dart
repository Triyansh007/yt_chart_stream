// lib/features/settings/settings_screen.dart

import 'package:flutter/material.dart';
import '../../shared/widgets/rounded_card.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    // Minimal settings scaffold for operator preferences
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(children: [
          RoundedCard(
            child: ListTile(
              title: const Text('Theme Mode'),
              subtitle: const Text('Dark (recommended)'),
              trailing: ElevatedButton(onPressed: () {}, child: const Text('Toggle')),
            ),
          ),
          const SizedBox(height: 8),
          RoundedCard(
            child: ListTile(
              title: const Text('Connection'),
              subtitle: const Text('Backend: Mock (use AppConfig to switch)'),
            ),
          ),
        ]),
      ),
    );
  }
}