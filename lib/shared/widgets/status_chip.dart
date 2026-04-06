// lib/shared/widgets/status_chip.dart

status_chip.dart

Create file


import 'package:flutter/material.dart';

class StatusChip extends StatelessWidget {
  final bool healthy;
  final String message;
  const StatusChip({Key? key, this.healthy = true, this.message = 'OK'}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(right: 12),
      child: Row(
        children: [
          Icon(healthy ? Icons.check_circle : Icons.error, color: healthy ? Colors.greenAccent : Colors.redAccent, size: 18),
          const SizedBox(width: 6),
          Text(message, style: const TextStyle(color: Colors.white70)),
        ],
      ),
    );
  }
}