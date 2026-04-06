// lib/features/splash/splash_screen.dart

import 'dart:async';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({Key? key}) : super(key: key);
  @override
  _SplashScreenState createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    // Simulate bootstrapping and then navigate to login or dashboard
    Timer(const Duration(seconds: 1), () {
      // For now just go to login
      context.go('/login');
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Text('YT Chart System', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 8),
          const SizedBox(
            width: 80,
            height: 80,
            child: CircularProgressIndicator(strokeWidth: 3),
          ),
          const SizedBox(height: 12),
          Text('Operator console booting...', style: Theme.of(context).textTheme.bodyMedium),
        ]),
      ),
    );
  }
}