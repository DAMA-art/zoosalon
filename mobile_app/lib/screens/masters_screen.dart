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

  String _formatRating(dynamic rating) {
    final num = double.tryParse(rating.toString()) ?? 0;
    return num.toStringAsFixed(1);
  }

  String _formatSchedule(dynamic scheduleData) {
    if (scheduleData == null) return 'График не указан';
    String scheduleStr = scheduleData.toString();
    if (scheduleStr.startsWith('{')) {
      try {
        final Map<String, dynamic> schedule = Map<String, dynamic>.from(
          (scheduleData is Map) ? scheduleData : {}
        );
        List<String> parts = [];
        if (schedule['mon_fri'] != null && schedule['mon_fri'].toString() != 'выходной') {
          parts.add('Пн-Пт: ${schedule['mon_fri']}');
        }
        if (schedule['sat'] != null && schedule['sat'].toString() != 'выходной') {
          parts.add('Сб: ${schedule['sat']}');
        }
        if (schedule['sun'] != null && schedule['sun'].toString() != 'выходной') {
          parts.add('Вс: ${schedule['sun']}');
        }
        return parts.isEmpty ? 'График уточняйте' : parts.join('\n');
      } catch (e) {
        return scheduleStr;
      }
    }
    return scheduleStr;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Наши мастера')),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _loadMasters,
              child: _masters.isEmpty
                  ? const Center(
                      child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                        Icon(Icons.person_off, size: 60, color: Colors.grey),
                        SizedBox(height: 16),
                        Text('Мастера не найдены', style: TextStyle(color: Colors.grey)),
                      ]),
                    )
                  : ListView.builder(
                      padding: const EdgeInsets.all(16),
                      itemCount: _masters.length,
                      itemBuilder: (context, index) {
                        final master = _masters[index];
                        return Card(
                          margin: const EdgeInsets.only(bottom: 12),
                          child: ExpansionTile(
                            leading: CircleAvatar(
                              radius: 30,
                              backgroundColor: Colors.teal.withValues(alpha: 0.1),
                              child: const Icon(Icons.person, color: Colors.teal),
                            ),
                            title: Text(master['full_name'] ?? '', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                            subtitle: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(master['specialization'] ?? '', style: const TextStyle(color: Colors.grey)),
                                const SizedBox(height: 4),
                                Row(
                                  children: [
                                    _buildBadge('Стаж ${master['experience_years'] ?? 0} лет', Colors.blue),
                                    const SizedBox(width: 8),
                                    _buildBadge('${master['completed_count'] ?? 0} работ', Colors.green),
                                  ],
                                ),
                              ],
                            ),
                            children: [
                              Padding(
                                padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Divider(),
                                    if (master['description'] != null) ...[
                                      Text('📝 ${master['description']}', style: const TextStyle(fontSize: 13)),
                                      const SizedBox(height: 8),
                                    ],
                                    const Text('📅 График работы:', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                                    const SizedBox(height: 4),
                                    Text(_formatSchedule(master['work_schedule']), style: const TextStyle(fontSize: 13, color: Colors.grey)),
                                    if (master['certificates'] != null) ...[
                                      const SizedBox(height: 8),
                                      const Text('📜 Сертификаты:', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                                      const SizedBox(height: 4),
                                      ..._parseCertificates(master['certificates']).map((cert) => Padding(
                                            padding: const EdgeInsets.only(left: 8, top: 2),
                                            child: Row(children: [
                                              const Icon(Icons.verified, size: 14, color: Colors.teal),
                                              const SizedBox(width: 4),
                                              Expanded(child: Text(cert, style: const TextStyle(fontSize: 12))),
                                            ]),
                                          )),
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

  Widget _buildBadge(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(10)),
      child: Text(text, style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w500)),
    );
  }
}