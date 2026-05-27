import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../services/api_service.dart';
import 'booking_screen.dart';

class AppointmentDetailScreen extends StatefulWidget {
  final int appointmentId;

  const AppointmentDetailScreen({super.key, required this.appointmentId});

  @override
  State<AppointmentDetailScreen> createState() => _AppointmentDetailScreenState();
}

class _AppointmentDetailScreenState extends State<AppointmentDetailScreen> {
  final ApiService _apiService = ApiService();
  Map<String, dynamic>? _appointment;
  bool _isLoading = true;

  final Map<String, String> _statusLabels = {
    'pending': 'Ожидает подтверждения',
    'confirmed': 'Подтверждена',
    'waiting_queue': 'В очереди ожидания',
    'in_progress': 'Выполняется',
    'completed': 'Завершена',
    'cancelled': 'Отменена',
  };

  @override
  void initState() {
    super.initState();
    _loadDetail();
  }

  Future<void> _loadDetail() async {
    try {
      final detail = await _apiService.getAppointmentById(widget.appointmentId);
      if (!mounted) return;
      setState(() {
        _appointment = detail;
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
    }
  }

  Future<void> _cancelAppointment() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Отменить запись?'),
        content: const Text('Это действие нельзя отменить.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Нет')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Да, отменить', style: TextStyle(color: Colors.red))),
        ],
      ),
    );

    if (confirm == true) {
      try {
        await _apiService.cancelAppointment(widget.appointmentId);
        _loadDetail();
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'), backgroundColor: Colors.red));
      }
    }
  }

  Future<void> _showReviewDialog() async {
    int rating = 5;
    final commentCtrl = TextEditingController();

    final result = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('Оставить отзыв'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Оцените услугу:'),
              const SizedBox(height: 8),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(5, (i) => IconButton(
                  icon: Icon(i < rating ? Icons.star : Icons.star_border, color: Colors.amber, size: 36),
                  onPressed: () => setDialogState(() => rating = i + 1),
                )),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: commentCtrl,
                decoration: const InputDecoration(labelText: 'Комментарий', hintText: 'Поделитесь впечатлениями...'),
                maxLines: 3,
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Отмена')),
            ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Отправить')),
          ],
        ),
      ),
    );

    if (result == true) {
      try {
        await _apiService.addReview(widget.appointmentId, rating, commentCtrl.text);
        _loadDetail();
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('⭐ Отзыв отправлен!'), backgroundColor: Colors.teal));
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'), backgroundColor: Colors.red));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(appBar: AppBar(title: const Text('Детали записи')), body: const Center(child: CircularProgressIndicator()));
    }

    if (_appointment == null) {
      return Scaffold(appBar: AppBar(title: const Text('Детали записи')), body: const Center(child: Text('Запись не найдена')));
    }

    final app = _appointment!;
    final status = app['status'] ?? 'pending';
    final services = app['services_details'] ?? [];
    final payments = app['payments'] ?? [];
    final review = app['review'];

    return Scaffold(
      appBar: AppBar(title: Text('Запись #${app['id']}')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Статус
            Card(
              color: _getStatusColor(status).withValues(alpha: 0.1),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    Icon(_getStatusIcon(status), color: _getStatusColor(status), size: 32),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        _statusLabels[status] ?? status,
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: _getStatusColor(status)),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 12),

            // Информация
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    _buildInfoRow('🐾 Питомец', app['pet_name'] ?? '—'),
                    _buildInfoRow('🐕 Порода', app['pet_breed'] ?? '—'),
                    _buildInfoRow('🎂 Возраст', '${app['pet_age'] ?? '—'} лет'),
                    if (app['master_name'] != null)
                      _buildInfoRow('👨‍🔧 Мастер', app['master_name']),
                    _buildInfoRow('📅 Дата', _formatDate(app['appointment_date'])),
                    if (app['notes'] != null && app['notes'].toString().isNotEmpty)
                      _buildInfoRow('📝 Заметка', app['notes']),
                    // Время окончания для in_progress
                    if (status == 'in_progress' && services is List && services.isNotEmpty) ...[
                      const Divider(),
                      _buildInfoRow('⏱ Расчётное время завершения', _calculateEndTime(app['appointment_date'], services)),
                    ],
                  ],
                ),
              ),
            ),

            const SizedBox(height: 12),

            // Услуги
            if (services is List && services.isNotEmpty) ...[
              const Text('✂️ Услуги', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              ...services.map((s) => Card(
                    child: ListTile(
                      leading: Icon(
                        s['is_completed'] == true ? Icons.check_circle : Icons.radio_button_unchecked,
                        color: s['is_completed'] == true ? Colors.green : Colors.grey,
                      ),
                      title: Text(s['service_name'] ?? ''),
                      subtitle: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('${s['price_at_time'] ?? s['price'] ?? 0} ₽', style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.teal)),
                          if (s['comment'] != null && s['comment'].toString().isNotEmpty)
                            Text('💬 ${s['comment']}', style: const TextStyle(fontSize: 12, color: Colors.grey)),
                        ],
                      ),
                      trailing: s['is_completed'] == true
                          ? const Chip(label: Text('Готово', style: TextStyle(fontSize: 11)), backgroundColor: Colors.green)
                          : const Chip(label: Text('Ожидает', style: TextStyle(fontSize: 11)), backgroundColor: Colors.orange),
                    ),
                  )),
            ],

            const SizedBox(height: 12),

            // Оплаты
            if (payments is List && payments.isNotEmpty) ...[
              const Text('💰 Оплаты', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              ...payments.map((p) => Card(
                    child: ListTile(
                      leading: const Icon(Icons.payment, color: Colors.green),
                      title: Text('${p['amount']} ₽', style: const TextStyle(fontWeight: FontWeight.bold)),
                      subtitle: Text('${_getPaymentMethod(p['payment_method'])} • Чек: ${p['receipt_number'] ?? '—'}'),
                    ),
                  )),
            ],

            // Отзыв
            if (review != null) ...[
              const SizedBox(height: 12),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Text('⭐ Ваш отзыв', style: TextStyle(fontWeight: FontWeight.bold)),
                          const SizedBox(width: 8),
                          ...List.generate(review['rating'] ?? 5, (_) => const Icon(Icons.star, color: Colors.amber, size: 18)),
                        ],
                      ),
                      if (review['comment'] != null && review['comment'].toString().isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(review['comment']),
                      ],
                    ],
                  ),
                ),
              ),
            ],

            const SizedBox(height: 16),

            // Кнопки действий
            if (status != 'completed' && status != 'cancelled')
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    onPressed: _cancelAppointment,
                    icon: const Icon(Icons.cancel, color: Colors.red),
                    label: const Text('Отменить запись', style: TextStyle(color: Colors.red)),
                    style: OutlinedButton.styleFrom(side: const BorderSide(color: Colors.red)),
                  ),
                ),
              ),

            // Перезаписаться для отменённых и очереди
            if (status == 'cancelled' || status == 'waiting_queue')
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const BookingScreen()),
                      ).then((_) => _loadDetail());
                    },
                    icon: const Icon(Icons.refresh),
                    label: const Text('Перезаписаться'),
                    style: ElevatedButton.styleFrom(backgroundColor: Colors.orange),
                  ),
                ),
              ),

            // Оставить отзыв
            if (status == 'completed' && review == null)
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: _showReviewDialog,
                  icon: const Icon(Icons.star),
                  label: const Text('Оставить отзыв'),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(fontWeight: FontWeight.w500)),
          const SizedBox(width: 8),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }

  String _calculateEndTime(dynamic dateStr, List services) {
    if (dateStr == null) return '—';
    try {
      final startDate = DateTime.parse(dateStr.toString());
      final totalMin = services.where((s) => s['is_completed'] != true).fold<int>(0, (sum, s) {
        final duration = s['duration_minutes'] ?? 0;
        return sum + (duration is int ? duration : 0);
      });
      final endDate = startDate.add(Duration(minutes: totalMin));
      return DateFormat('HH:mm').format(endDate);
    } catch (e) {
      return '—';
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'pending': return Colors.orange;
      case 'confirmed': return Colors.blue;
      case 'waiting_queue': return Colors.purple;
      case 'in_progress': return Colors.amber;
      case 'completed': return Colors.green;
      case 'cancelled': return Colors.red;
      default: return Colors.grey;
    }
  }

  IconData _getStatusIcon(String status) {
    switch (status) {
      case 'pending': return Icons.hourglass_empty;
      case 'confirmed': return Icons.check_circle_outline;
      case 'waiting_queue': return Icons.queue;
      case 'in_progress': return Icons.timelapse;
      case 'completed': return Icons.check_circle;
      case 'cancelled': return Icons.cancel;
      default: return Icons.help;
    }
  }

  String _formatDate(dynamic dateStr) {
    if (dateStr == null) return '—';
    try {
      return DateFormat('dd.MM.yyyy HH:mm').format(DateTime.parse(dateStr.toString()));
    } catch (e) {
      return dateStr.toString();
    }
  }

  String _getPaymentMethod(String? method) {
    switch (method) {
      case 'cash': return 'Наличные';
      case 'card': return 'Карта';
      case 'online': return 'Онлайн';
      default: return method ?? '—';
    }
  }
}