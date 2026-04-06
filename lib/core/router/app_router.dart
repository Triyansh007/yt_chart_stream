// lib/core/router/app_router.dart

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../features/splash/splash_screen.dart';
import '../../features/auth/login_screen.dart';
import '../../features/dashboard/dashboard_screen.dart';
import '../../features/stream_control/stream_control_screen.dart';
import '../../features/markets/markets_screen.dart';
import '../../features/layouts/layouts_screen.dart';
import '../../features/presets/presets_screen.dart';
import '../../features/settings/settings_screen.dart';

class AppRouter {
  static final GoRouter router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(
        path: '/',
        name: 'splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: '/login',
        name: 'login',
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: '/dashboard',
        name: 'dashboard',
        builder: (context, state) => const DashboardScreen(),
        routes: [
          GoRoute(
            path: 'stream',
            name: 'stream_control',
            builder: (context, state) => const StreamControlScreen(),
          ),
          GoRoute(
            path: 'markets',
            name: 'markets',
            builder: (context, state) => const MarketsScreen(),
          ),
          GoRoute(
            path: 'layouts',
            name: 'layouts',
            builder: (context, state) => const LayoutsScreen(),
          ),
          GoRoute(
            path: 'presets',
            name: 'presets',
            builder: (context, state) => const PresetsScreen(),
          ),
          GoRoute(
            path: 'settings',
            name: 'settings',
            builder: (context, state) => const SettingsScreen(),
          ),
        ],
      ),
    ],
    debugLogDiagnostics: false,
  );
}