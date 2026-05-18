import 'package:flutter/material.dart';
import '../services/api_service.dart';

class MastersScreen extends StatefulWidget {
  const MastersScreen({super.key});

  @override
  State<MastersScreen> createState() => _MastersScreenState();
}

class _MastersScreenState extends State<MastersScreen> {
  final ApiService _apiService = ApiService();
  List<dynamic> _masters = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadMasters();
  }

  Future<void> _loadMasters() async {
    try {
      final masters = await _apiService.getMasters();
      if (!mounted) return;
      setState(() {
        _masters = masters;
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Наши мастера')),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _loadMasters,
              child: ListView.builder(
                padding: const EdgeInsets.all(16),
                itemCount: _masters.length,
                itemBuilder: (context, index) {
                  final master = _masters[index];
                  return Card(
                    margin: const EdgeInsets.only(bottom: 12),
                    child: InkWell(
                      onTap: () async {
                        final detail = await _apiService.getMasterById(master['id']);
                        if (!context.mounted) return;
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => MasterDetailScreen(master: detail)),
                        );
                      },
                      borderRadius: BorderRadius.circular(16),
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Row(
                          children: [
                            CircleAvatar(
                              radius: 35,
                              backgroundColor: Colors.teal.withValues(alpha: 0.1),
                              child: const Icon(Icons.person, size: 35, color: Colors.teal),
                            ),
                            const SizedBox(width: 16),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(master['full_name'] ?? '', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
                                  Text(master['specialization'] ?? '', style: const TextStyle(color: Colors.grey)),
                                  const SizedBox(height: 4),
                                  Row(
                                    children: [
                                      _buildBadge('Стаж ${master['experience_years'] ?? 0} лет', Colors.blue),
                                      const SizedBox(width: 8),
                                      _buildBadge('${master['completed_count'] ?? 0} работ', Colors.green),
                                    ],
                                  ),
                                  const SizedBox(height: 4),
                                  Row(
                                    children: [
                                      const Icon(Icons.star, size: 16, color: Colors.amber),
                                      Text(' ${(master['avg_rating'] ?? 0).toStringAsFixed(1)}', style: const TextStyle(fontWeight: FontWeight.w500)),
                                      Text(' (${master['reviews_count'] ?? 0} отзывов)', style: const TextStyle(color: Colors.grey, fontSize: 12)),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                            const Icon(Icons.chevron_right),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
    );
  }

  Widget _buildBadge(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Text(text, style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w500)),
    );
  }
}

class MasterDetailScreen extends StatelessWidget {
  final dynamic master;

  const MasterDetailScreen({super.key, required this.master});

  @override
  Widget build(BuildContext context) {
    final certificates = _parseCertificates(master['certificates']);
    final reviews = master['reviews'] as List<dynamic>? ?? [];

    return Scaffold(
      appBar: AppBar(title: Text(master['full_name'] ?? 'Мастер')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: CircleAvatar(
                radius: 60,
                backgroundColor: Colors.teal.withValues(alpha: 0.1),
                child: const Icon(Icons.person, size: 60, color: Colors.teal),
              ),
            ),
            const SizedBox(height: 16),
            Center(child: Text(master['full_name'] ?? '', style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold))),
            Center(child: Text(master['specialization'] ?? '', style: const TextStyle(fontSize: 16, color: Colors.grey))),
            const SizedBox(height: 8),
            Center(
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  ...List.generate(5, (i) => Icon(
                    i < (master['avg_rating'] ?? 0).round() ? Icons.star : Icons.star_border,
                    color: Colors.amber, size: 20,
                  )),
                  const SizedBox(width: 8),
                  Text('${(master['avg_rating'] ?? 0).toStringAsFixed(1)} (${master['reviews_count'] ?? 0} отзывов)'),
                ],
              ),
            ),
            const SizedBox(height: 20),

            _buildInfoCard('📋 Стаж работы', '${master['experience_years'] ?? 0} лет'),
            _buildInfoCard('📝 Описание', master['description'] ?? 'Нет описания'),
            _buildInfoCard('📊 Выполнено работ', '${master['completed_count'] ?? 0}'),

            if (certificates.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text('📜 Сертификаты', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              ...certificates.map((cert) => Card(
                    child: ListTile(
                      leading: const Icon(Icons.verified, color: Colors.teal),
                      title: Text(cert),
                    ),
                  )),
            ],

            if (reviews.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text('⭐ Отзывы клиентов', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              ...reviews.map((review) => Card(
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(review['client_name'] ?? '', style: const TextStyle(fontWeight: FontWeight.bold)),
                              const SizedBox(width: 8),
                              ...List.generate(review['rating'] ?? 5, (_) => const Icon(Icons.star, color: Colors.amber, size: 14)),
                            ],
                          ),
                          if (review['comment_text'] != null && review['comment_text'].toString().isNotEmpty) ...[
                            const SizedBox(height: 4),
                            Text(review['comment_text'], style: const TextStyle(color: Colors.grey)),
                          ],
                          if (review['pet_name'] != null)
                            Text('🐾 ${review['pet_name']}', style: const TextStyle(fontSize: 12, color: Colors.grey)),
                        ],
                      ),
                    ),
                  )),
            ],
          ],
        ),
      ),
    );
  }

  List<String> _parseCertificates(dynamic certs) {
    if (certs == null) return [];
    if (certs is List) return certs.map((c) => c.toString()).toList();
    if (certs is String) {
      try {
        return certs.replaceAll('[', '').replaceAll(']', '').replaceAll('"', '').split(',').map((c) => c.trim()).where((c) => c.isNotEmpty).toList();
      } catch (_) {}
    }
    return [];
  }

  Widget _buildInfoCard(String title, String content) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('$title: ', style: const TextStyle(fontWeight: FontWeight.bold)),
            Expanded(child: Text(content)),
          ],
        ),
      ),
    );
  }
}