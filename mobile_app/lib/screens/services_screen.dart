import 'package:flutter/material.dart';
import '../services/api_service.dart';

class ServicesScreen extends StatefulWidget {
  const ServicesScreen({super.key});

  @override
  State<ServicesScreen> createState() => _ServicesScreenState();
}

class _ServicesScreenState extends State<ServicesScreen> {
  final ApiService _apiService = ApiService();
  List<dynamic> _allServices = [];
  List<dynamic> _filteredServices = [];
  bool _isLoading = true;
  String _selectedFilter = 'all';

  @override
  void initState() {
    super.initState();
    _loadServices();
  }

  Future<void> _loadServices() async {
    try {
      final services = await _apiService.getServices();
      if (!mounted) return;
      setState(() {
        _allServices = services;
        _applyFilter();
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
    }
  }

  void _applyFilter() {
    if (_selectedFilter == 'all') {
      _filteredServices = List.from(_allServices);
    } else {
      _filteredServices = _allServices
          .where((s) => s['for_species'] == _selectedFilter || s['for_species'] == 'all')
          .toList();
    }
  }

  String _formatPrice(dynamic price) {
    if (price == null) return '0';
    final num = double.tryParse(price.toString()) ?? 0;
    return num.toStringAsFixed(0);
  }

  Color _getCategoryColor(String? category) {
    switch (category) {
      case 'grooming': return Colors.blue;
      case 'hygiene': return Colors.green;
      case 'washing': return Colors.orange;
      case 'dental': return Colors.purple;
      default: return Colors.grey;
    }
  }

  String _getCategoryLabel(String? category) {
    switch (category) {
      case 'grooming': return 'Груминг';
      case 'hygiene': return 'Гигиена';
      case 'washing': return 'Мытьё';
      case 'dental': return 'Уход';
      default: return 'Базовая';
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    return Column(
      children: [
        // Фильтры
        Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              _buildFilterChip('Все', 'all'),
              const SizedBox(width: 8),
              _buildFilterChip('🐕 Собаки', 'dog'),
              const SizedBox(width: 8),
              _buildFilterChip('🐱 Кошки', 'cat'),
            ],
          ),
        ),

        // Список услуг
        Expanded(
          child: RefreshIndicator(
            onRefresh: _loadServices,
            child: _filteredServices.isEmpty
                ? const Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.content_cut, size: 60, color: Colors.grey),
                        SizedBox(height: 16),
                        Text('Нет услуг по выбранному фильтру', style: TextStyle(color: Colors.grey)),
                      ],
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    itemCount: _filteredServices.length,
                    itemBuilder: (context, index) {
                      final service = _filteredServices[index];
                      final category = service['category'];
                      final categoryColor = _getCategoryColor(category);

                      return Card(
                        margin: const EdgeInsets.only(bottom: 10),
                        child: ExpansionTile(
                          leading: Container(
                            width: 44,
                            height: 44,
                            decoration: BoxDecoration(
                              color: categoryColor.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Icon(Icons.content_cut, color: categoryColor, size: 22),
                          ),
                          title: Text(
                            service['name'] ?? '',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                          ),
                          subtitle: Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                decoration: BoxDecoration(
                                  color: categoryColor.withValues(alpha: 0.1),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  _getCategoryLabel(category),
                                  style: TextStyle(fontSize: 11, color: categoryColor),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                '${service['duration_minutes'] ?? 0} мин',
                                style: const TextStyle(fontSize: 12, color: Colors.grey),
                              ),
                              const Spacer(),
                              Text(
                                '${_formatPrice(service['price'])} ₽',
                                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.teal),
                              ),
                            ],
                          ),
                          children: [
                            Padding(
                              padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (service['description'] != null)
                                    Text(service['description'], style: const TextStyle(color: Colors.grey)),
                                  if (service['full_description'] != null) ...[
                                    const SizedBox(height: 8),
                                    Text(service['full_description'], style: const TextStyle(fontSize: 13)),
                                  ],
                                ],
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ),
      ],
    );
  }

  Widget _buildFilterChip(String label, String value) {
    final isSelected = _selectedFilter == value;
    return Expanded(
      child: FilterChip(
        label: Text(label, style: TextStyle(fontSize: 13, color: isSelected ? Colors.white : Colors.black87)),
        selected: isSelected,
        onSelected: (_) {
          setState(() {
            _selectedFilter = value;
            _applyFilter();
          });
        },
        backgroundColor: Colors.grey[100],
        selectedColor: Colors.teal,
        checkmarkColor: Colors.white,
        side: BorderSide.none,
      ),
    );
  }
}