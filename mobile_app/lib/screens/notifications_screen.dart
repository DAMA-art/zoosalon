import 'package:flutter/material.dart';
import '../services/api_service.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  final ApiService _apiService = ApiService();
  List<dynamic> _notifications = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadNotifications();
  }

  Future<void> _loadNotifications() async {
    try {
      final notifications = await _apiService.getNotifications();
      if (!mounted) return;
      setState(() {
        _notifications = notifications;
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
      appBar: AppBar(title: const Text('Уведомления')),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _notifications.isEmpty
              ? const Center(
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                    Icon(Icons.notifications_none, size: 60, color: Colors.grey),
                    SizedBox(height: 16),
                    Text('Уведомлений пока нет', style: TextStyle(color: Colors.grey, fontSize: 16)),
                  ]),
                )
              : RefreshIndicator(
                  onRefresh: _loadNotifications,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(12),
                    itemCount: _notifications.length,
                    itemBuilder: (context, index) {
                      final notif = _notifications[index];
                      final isUnread = notif['status'] == 'unread';
                      final type = notif['type'] ?? 'info';

                      IconData icon;
                      Color color;
                      switch (type) {
                        case 'completed': icon = Icons.check_circle; color = Colors.green; break;
                        case 'reminder': icon = Icons.alarm; color = Colors.orange; break;
                        case 'payment': icon = Icons.payment; color = Colors.blue; break;
                        case 'status_change': icon = Icons.sync; color = Colors.purple; break;
                        default: icon = Icons.info; color = Colors.teal;
                      }

                      return Card(
                        color: isUnread ? Colors.teal.withValues(alpha: 0.05) : null,
                        margin: const EdgeInsets.only(bottom: 8),
                        child: ListTile(
                          leading: Icon(icon, color: color),
                          title: Text(notif['title'] ?? '', style: TextStyle(fontWeight: isUnread ? FontWeight.bold : FontWeight.normal)),
                          subtitle: Text(notif['message'] ?? '', maxLines: 2, overflow: TextOverflow.ellipsis),
                          trailing: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(_formatDate(notif['created_at']), style: const TextStyle(fontSize: 11, color: Colors.grey)),
                              if (isUnread) const SizedBox(height: 4, width: 8, child: CircleAvatar(backgroundColor: Colors.teal, radius: 4)),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
    );
  }

  String _formatDate(dynamic dateStr) {
    if (dateStr == null) return '';
    try {
      final date = DateTime.parse(dateStr.toString());
      final now = DateTime.now();
      if (date.day == now.day && date.month == now.month && date.year == now.year) {
        return '${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';
      }
      return '${date.day.toString().padLeft(2, '0')}.${date.month.toString().padLeft(2, '0')}';
    } catch (_) {
      return '';
    }
  }
}