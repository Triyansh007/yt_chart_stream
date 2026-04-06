// lib/shared/widgets/toggle_control.dart

import 'package:flutter/material.dart';

class ToggleControl extends StatelessWidget {
  final bool value;
  final ValueChanged<bool> onChanged;
  final String label;
  const ToggleControl({Key? key, required this.value, required this.onChanged, required this.label}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      Expanded(child: Text(label)),
      Switch(value: value, onChanged: onChanged),
    ]);
  }
}