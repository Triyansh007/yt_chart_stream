// lib/shared/widgets/rounded_card.dart

import 'package:flutter/material.dart';

class RoundedCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  const RoundedCard({Key? key, required this.child, this.padding = const EdgeInsets.all(8)}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: padding,
        child: child,
      ),
    );
  }
}