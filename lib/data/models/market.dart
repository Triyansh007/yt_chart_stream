// lib/data/models/market.dart

class Market {
  final String id;
  final String name;
  final String type; // crypto, forex, stock, MCX
  final bool enabled;

  const Market({required this.id, required this.name, required this.type, this.enabled = true});
}