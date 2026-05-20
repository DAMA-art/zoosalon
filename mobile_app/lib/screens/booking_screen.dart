import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:http/http.dart' as http;
import '../services/api_service.dart';

class BookingScreen extends StatefulWidget {
  const BookingScreen({super.key});

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  final ApiService _apiService = ApiService();

  List<dynamic> _pets = [];
  List<dynamic> _allServices = [];
  List<dynamic> _masters = [];
  
  dynamic _selectedPet;
  final List<int> _selectedServiceIds = [];
  dynamic _selectedMaster;
  DateTime? _selectedDate;
  TimeOfDay? _selectedTime;
  final _notesCtrl = TextEditingController();

  bool _isLoading = true;
  bool _isSubmitting = false;

  final List<String> _dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  final Map<String, String> _dayLabels = {
    'mon': 'Пн', 'tue': 'Вт', 'wed': 'Ср', 'thu': 'Чт', 'fri': 'Пт', 'sat': 'Сб', 'sun': 'Вс',
  };

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  @override
  void dispose() {
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    try {
      final results = await Future.wait([
        _apiService.getMyPets(),
        _apiService.getServices(),
        _apiService.getMasters(),
      ]);
      if (!mounted) return;
      setState(() {
        _pets = results[0];
        _allServices = results[1];
        _masters = results[2];
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
    }
  }

  List<dynamic> _getFilteredServices() {
    if (_selectedPet == null) return [];
    final species = _selectedPet['species'] ?? 'dog';
    return _allServices.where((s) {
      final forSpecies = s['for_species'] ?? 'all';
      return forSpecies == 'all' || forSpecies == species;
    }).toList();
  }

  int _getTotalDuration() {
    int total = 0;
    for (final id in _selectedServiceIds) {
      final service = _allServices.firstWhere((s) => s['id'] == id, orElse: () => {});
      if (service.isNotEmpty) {
        total += (service['duration_minutes'] as int?) ?? 0;
      }
    }
    return total;
  }

  Map<String, String> _parseSchedule(dynamic scheduleData) {
    final Map<String, String> result = {};
    if (scheduleData == null) return result;
    try {
      final Map<String, dynamic> schedule = scheduleData is Map ? Map<String, dynamic>.from(scheduleData) : {};
      for (final day in _dayNames) {
        if (schedule[day] != null) result[day] = schedule[day].toString();
      }
    } catch (_) {}
    return result;
  }

  void _showMasterSlots(dynamic master) async {
    if (_selectedDate == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Сначала выберите дату')));
      return;
    }

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(master['full_name'] ?? 'Мастер'),
        content: SizedBox(
          width: double.maxFinite,
          child: FutureBuilder<List<Map<String, dynamic>>>(
            future: _getMasterSlots(master),
            builder: (ctx, snapshot) {
              if (!snapshot.hasData) {
                return const Center(child: CircularProgressIndicator());
              }
              final slots = snapshot.data!;
              if (slots.isEmpty) {
                return const Text('Нет данных о слотах');
              }
              final freeSlots = slots.where((s) => s['is_busy'] == false).length;
              final busySlots = slots.where((s) => s['is_busy'] == true).length;
              
              return Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(children: [
                    Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4), decoration: BoxDecoration(color: Colors.green.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(6)), child: Text('Свободно: $freeSlots', style: const TextStyle(fontSize: 12, color: Colors.green))),
                    const SizedBox(width: 8),
                    Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4), decoration: BoxDecoration(color: Colors.red.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(6)), child: Text('Занято: $busySlots', style: const TextStyle(fontSize: 12, color: Colors.red))),
                  ]),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 4, runSpacing: 4,
                    children: slots.map((slot) => Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: slot['is_busy'] == true ? Colors.red.withValues(alpha: 0.1) : Colors.green.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(slot['time'] ?? '', style: TextStyle(fontSize: 11, color: slot['is_busy'] == true ? Colors.red : Colors.green)),
                    )).toList(),
                  ),
                ],
              );
            },
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Закрыть')),
          ElevatedButton(
            onPressed: () {
              setState(() => _selectedMaster = master);
              Navigator.pop(ctx);
            },
            child: const Text('Выбрать этого мастера'),
          ),
        ],
      ),
    );
  }

  Future<List<Map<String, dynamic>>> _getMasterSlots(dynamic master) async {
    try {
      final dateStr = '${_selectedDate!.year}-${_selectedDate!.month.toString().padLeft(2, '0')}-${_selectedDate!.day.toString().padLeft(2, '0')}';
      final token = await _apiService.token;
      final response = await http.get(
        Uri.parse('${ApiService.baseUrl}/masters/${master['id']}/slots?date=$dateStr'),
        headers: token != null ? {'Authorization': 'Bearer $token'} : {},
      );
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return List<Map<String, dynamic>>.from(data['slots'] ?? []);
      }
    } catch (_) {}
    return [];
  }

  Future<void> _selectDate() async {
    final date = await showDatePicker(
      context: context,
      initialDate: DateTime.now().add(const Duration(days: 1)),
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 60)),
    );
    if (date != null) setState(() => _selectedDate = date);
  }

  Future<void> _selectTime() async {
    final time = await showTimePicker(
      context: context,
      initialTime: const TimeOfDay(hour: 10, minute: 0),
    );
    if (time != null) setState(() => _selectedTime = time);
  }

  Future<void> _submit() async {
    if (_selectedPet == null) { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Выберите питомца'))); return; }
    if (_selectedServiceIds.isEmpty) { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Выберите услуги'))); return; }
    if (_selectedDate == null || _selectedTime == null) { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Выберите дату и время'))); return; }

    setState(() => _isSubmitting = true);
    try {
      final appointmentDate = DateTime(_selectedDate!.year, _selectedDate!.month, _selectedDate!.day, _selectedTime!.hour, _selectedTime!.minute);
      await _apiService.createAppointment(petId: _selectedPet['id'], masterId: _selectedMaster?['id'], appointmentDate: appointmentDate.toIso8601String(), serviceIds: _selectedServiceIds, notes: _notesCtrl.text.trim());
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('✅ Запись создана!'), backgroundColor: Colors.teal));
      Navigator.pop(context, true);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'), backgroundColor: Colors.red));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return Scaffold(appBar: AppBar(title: const Text('Запись на услугу')), body: const Center(child: CircularProgressIndicator()));

    final filteredServices = _getFilteredServices();
    final totalDuration = _getTotalDuration();

    return Scaffold(
      appBar: AppBar(title: const Text('Запись на услугу')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _sectionTitle('1. Выберите питомца', Icons.pets),
          const SizedBox(height: 8),
          if (_pets.isEmpty) _emptyCard('Нет питомцев')
          else ..._pets.map((pet) => _selectCard(pet['name'] ?? '', '${pet['breed'] ?? ''} • ${pet['species'] == 'cat' ? 'Кошка' : 'Собака'}', pet['species'] == 'cat' ? '🐱' : '🐕', _selectedPet?['id'] == pet['id'], () {
            setState(() { _selectedPet = (_selectedPet?['id'] == pet['id']) ? null : pet; _selectedServiceIds.clear(); });
          })),

          if (_selectedPet != null) ...[
            const SizedBox(height: 20),
            _sectionTitle('2. Выберите услуги', Icons.content_cut),
            Text(_selectedPet?['species'] == 'cat' ? '🐱 Услуги для кошек + общие' : '🐕 Услуги для собак + общие', style: const TextStyle(fontSize: 13, color: Colors.teal)),
            if (totalDuration > 0) Text('⏱ Длительность: ~$totalDuration мин (~${(totalDuration / 60).toStringAsFixed(1)} ч)', style: const TextStyle(fontSize: 13, color: Colors.orange)),
            const SizedBox(height: 8),
            if (filteredServices.isEmpty) _emptyCard('Нет услуг')
            else ...filteredServices.map((s) => _selectCard(s['name'] ?? '', '${s['price']} ₽ • ${s['duration_minutes']} мин', '✂️', _selectedServiceIds.contains(s['id']), () {
              setState(() { final id = s['id'] as int; if (_selectedServiceIds.contains(id)) { _selectedServiceIds.remove(id); } else { _selectedServiceIds.add(id); } });
            })),
          ],

          const SizedBox(height: 20),
          _sectionTitle('3. Выберите мастера', Icons.person),
          if (_selectedDate != null) Text('📅 ${DateFormat('dd.MM.yyyy').format(_selectedDate!)}', style: const TextStyle(fontSize: 13, color: Colors.teal)),
          const SizedBox(height: 8),
          ..._masters.map((master) {
            final schedule = _parseSchedule(master['work_schedule']);
            final isSelected = _selectedMaster?['id'] == master['id'];
            final dayKey = _selectedDate != null ? _dayNames[_selectedDate!.weekday % 7] : null;
            final todaySchedule = dayKey != null ? (schedule[dayKey] ?? 'Не указано') : 'Выберите дату';
            final isDayOff = todaySchedule == 'выходной';
            return Card(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: isSelected ? Colors.teal : Colors.transparent, width: 2)),
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: CircleAvatar(backgroundColor: Colors.teal.withValues(alpha: 0.1), child: const Icon(Icons.person, color: Colors.teal)),
                title: Text(master['full_name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w500)),
                subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('Стаж ${master['experience_years'] ?? 0} лет', style: const TextStyle(fontSize: 12)),
                  if (_selectedDate != null) Text('Сегодня: $todaySchedule', style: TextStyle(fontSize: 12, color: isDayOff ? Colors.red : Colors.green)),
                ]),
                trailing: Row(mainAxisSize: MainAxisSize.min, children: [
                  IconButton(icon: const Icon(Icons.calendar_month, color: Colors.blue), onPressed: () => _showMasterSlots(master), tooltip: 'Слоты'),
                  isSelected ? const Icon(Icons.check_circle, color: Colors.teal) : TextButton(onPressed: isDayOff ? null : () => setState(() => _selectedMaster = master), child: Text(isDayOff ? 'Вых.' : 'Выбрать')),
                ]),
              ),
            );
          }),

          const SizedBox(height: 20),
          _sectionTitle('4. Дата и время', Icons.calendar_today),
          const SizedBox(height: 8),
          Row(children: [
            Expanded(child: OutlinedButton.icon(onPressed: _selectDate, icon: const Icon(Icons.calendar_today), label: Text(_selectedDate != null ? DateFormat('dd.MM.yyyy').format(_selectedDate!) : 'Дата'))),
            const SizedBox(width: 12),
            Expanded(child: OutlinedButton.icon(onPressed: _selectTime, icon: const Icon(Icons.access_time), label: Text(_selectedTime != null ? _selectedTime!.format(context) : 'Время'))),
          ]),
          if (totalDuration > 0) Padding(padding: const EdgeInsets.only(top: 8), child: Text('⏱ Окончание: ${_calculateEndTime()}', style: const TextStyle(fontSize: 13, color: Colors.orange))),

          const SizedBox(height: 20),
          _sectionTitle('5. Комментарий', Icons.note),
          const SizedBox(height: 8),
          TextField(controller: _notesCtrl, decoration: const InputDecoration(hintText: 'Особые пожелания...', border: OutlineInputBorder()), maxLines: 2),

          const SizedBox(height: 32),
          SizedBox(width: double.infinity, child: ElevatedButton(onPressed: _isSubmitting ? null : _submit, child: _isSubmitting ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2)) : const Text('Записаться', style: TextStyle(fontSize: 18)))),
        ]),
      ),
    );
  }

  String _calculateEndTime() {
    if (_selectedTime == null) return '—';
    final totalMin = _getTotalDuration();
    final endHour = _selectedTime!.hour + (_selectedTime!.minute + totalMin) ~/ 60;
    final endMin = (_selectedTime!.minute + totalMin) % 60;
    return '${endHour.toString().padLeft(2, '0')}:${endMin.toString().padLeft(2, '0')}';
  }

  Widget _sectionTitle(String title, IconData icon) => Row(children: [Icon(icon, color: Colors.teal, size: 20), const SizedBox(width: 8), Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold))]);
  Widget _selectCard(String title, String subtitle, String icon, bool isSelected, VoidCallback onTap) => Card(shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: isSelected ? Colors.teal : Colors.transparent, width: 2)), margin: const EdgeInsets.only(bottom: 8), child: ListTile(leading: Text(icon, style: const TextStyle(fontSize: 28)), title: Text(title, style: const TextStyle(fontWeight: FontWeight.w500)), subtitle: Text(subtitle, style: const TextStyle(fontSize: 12)), trailing: isSelected ? const Icon(Icons.check_circle, color: Colors.teal) : const Icon(Icons.circle_outlined), onTap: onTap));
  Widget _emptyCard(String text) => Card(child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [const Icon(Icons.info_outline, color: Colors.grey), const SizedBox(width: 12), Expanded(child: Text(text, style: const TextStyle(color: Colors.grey)))])));
}