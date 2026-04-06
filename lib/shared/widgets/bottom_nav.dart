//: lib/shared/widgets/bottom_nav.dart

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class BottomNavBar extends StatelessWidget {
  const BottomNavBar({Key? key}) : super(key: key);

  int _locationToIndex(String location) {
    if (location.startsWith('/dashboard/stream')) return 1;
    if (location.startsWith('/dashboard/markets')) return 2;
    if (location.startsWith('/dashboard/layouts')) return 3;
    if (location.startsWith('/dashboard/presets')) return 4;
    if (location.startsWith('/dashboard/settings')) return 5;
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final loc = GoRouter.of(context).location;
    final idx = _locationToIndex(loc);
    return BottomNavigationBar(
      currentIndex: idx,
      onTap: (i) {
        switch (i) {
          case 0:
            context.go('/dashboard');
            break;
          case 1:
            context.go('/dashboard/stream');
            break;
          case 2:
            context.go('/dashboard/markets');
            break;
          case 3:
            context.go('/dashboard/layouts');
            break;
          case 4:
            context.go('/dashboard/presets');
            break;
          case 5:
            context.go('/dashboard/settings');
            break;
        }
      },
      backgroundColor: Theme.of(context).colorScheme.surface,
      type: BottomNavigationBarType.fixed,
      items: const [
        BottomNavigationBarItem(icon: Icon(Icons.dashboard), label: 'Home'),
        BottomNavigationBarItem(icon: Icon(Icons.wifi_tethering), label: 'Stream'),
        BottomNavigationBarItem(icon: Icon(Icons.show_chart), label: 'Markets'),
        BottomNavigationBarItem(icon: Icon(Icons.grid_view), label: 'Layouts'),
        BottomNavigationBarItem(icon: Icon(Icons.save), label: 'Presets'),
        BottomNavigationBarItem(icon: Icon(Icons.settings), label: 'Settings'),
      ],
    );
  }
}