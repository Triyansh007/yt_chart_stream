// lib/core/constants/api_endpoints.dart

import 'package:flutter/material.dart';

class AppTheme {
  static ThemeData dark() {
    final base = ThemeData.dark(useMaterial3: true);
    return base.copyWith(
      colorScheme: ColorScheme.dark(
        primary: const Color(0xFF39B5E0),
        onPrimary: Colors.black,
        secondary: const Color(0xFF2AC48A),
        surface: const Color(0xFF121212),
        background: const Color(0xFF0E0E0E),
      ),
      scaffoldBackgroundColor: const Color(0xFF0E0E0E),
      cardTheme: const CardTheme(
        color: Color(0xFF121212),
        elevation: 6,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(12)),
        ),
      ),
      textTheme: base.textTheme.apply(
        bodyColor: Colors.white70,
        displayColor: Colors.white,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: Color(0xFF0B0B0B),
        elevation: 2,
      ),
      checkboxTheme: CheckboxThemeData(
        fillColor: MaterialStateProperty.all(const Color(0xFF39B5E0)),
      ),
    );
  }

  static ThemeData light() {
    return ThemeData.light(useMaterial3: true);
  }
}