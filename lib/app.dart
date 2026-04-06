**Comparing edits**

I need to apply the suggested edit to the original. Alright, let's see... they look identical at first glance. Oh wait, the suggested edit uses double quotes while the original has single quotes? Actually, no, the original also had single quotes. Hm, I'm getting a bit confused here. I’ll have to double-check the differences to ensure I make the right adjustments. It's crucial to get this detail right!**Comparing edits**

I need to apply the suggested edit to the original. Alright, let's see... they look identical at first glance. Oh wait, the suggested edit uses double quotes while the original has single quotes? Actually, no, the original also had single quotes. Hm, I'm getting a bit confused here. I’ll have to double-check the differences to ensure I make the right adjustments. It's crucial to get this detail right!**Analyzing code differences**

Okay, I've got the original and the suggested edit side by side. They look almost identical at a glance. I need to take a closer look to find any differences. It seems like the only differences might be line endings, which could be CRLF vs. LF, and maybe the semicolons. I should confirm these variations to ensure everything is consistent. Getting these details right is important for clean code!**Analyzing code differences**

Okay, I've got the original and the suggested edit side by side. They look almost identical at a glance. I need to take a closer look to find any differences. It seems like the only differences might be line endings, which could be CRLF vs. LF, and maybe the semicolons. I should confirm these variations to ensure everything is consistent. Getting these details right is important for clean code!import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/theme/app_theme.dart';
import 'core/router/app_router.dart';
import 'core/constants/app_config.dart';

class App extends ConsumerWidget {
  const App({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = AppRouter.router;
    return MaterialApp.router(
      title: AppConfig.appName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(), // still keep a light variant
      darkTheme: AppTheme.dark(),
      themeMode: ThemeMode.dark,
      routerDelegate: router.routerDelegate,
      routeInformationParser: router.routeInformationParser,
      routeInformationProvider: router.routeInformationProvider,
    );
  }
}
    return MaterialApp.router(
      title: AppConfig.appName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(), // still keep a light variant
      darkTheme: AppTheme.dark(),
      themeMode: ThemeMode.dark,
      routerDelegate: router.routerDelegate,
      routeInformationParser: router.routeInformationParser,
      routeInformationProvider: router.routeInformationProvider,
    );
  }
}