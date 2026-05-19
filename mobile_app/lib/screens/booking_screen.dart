import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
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
    if (_selectedPet == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Выберите питомца')));
      return;
    }
    if (_selectedServiceIds.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Выберите хотя бы одну услугу')));
      return;
    }
    if (_selectedDate == null || _selectedTime == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Выберите дату и время')));
      return;
    }

    setState(() => _isSubmitting = true);

    try {
      final appointmentDate = DateTime(
        _selectedDate!.year, _selectedDate!.month, _selectedDate!.day,
        _selectedTime!.hour, _selectedTime!.minute,
      );

      await _apiService.createAppointment(
        petId: _selectedPet['id'],
        masterId: _selectedMaster?['id'],
        appointmentDate: appointmentDate.toIso8601String(),
        serviceIds: _selectedServiceIds,
        notes: _notesCtrl.text.trim(),
      );

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('✅ Запись успешно создана!'), backgroundColor: Colors.teal),
      );
      Navigator.pop(context, true);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'), backgroundColor: Colors.red));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  Map<String, String> _parseSchedule(dynamic scheduleData) {
    final Map<String, String> result = {};
    if (scheduleData == null) return result;
    try {
      final Map<String, dynamic> schedule = 
          scheduleData is Map ? Map<String, dynamic>.from(scheduleData) : {};
      if (schedule['mon_fri'] != null) result['mon_fri'] = schedule['mon_fri'].toString();
      if (schedule['sat'] != null) result['sat'] = schedule['sat'].toString();
      if (schedule['sun'] != null) result['sun'] = schedule['sun'].toString();
    } catch (_) {}
    return result;
  }

  String _getFreeSlots(dynamic master) {
    if (_selectedDate == null) return 'Выберите дату';
    final weekday = _selectedDate!.weekday;
    final schedule = _parseSchedule(master['work_schedule']);
    
    if (weekday >= 1 && weekday <= 5 && schedule.containsKey('mon_fri')) {
      if (schedule['mon_fri'] == 'выходной') return 'Выходной';
      return 'Свободных окон: ≈ ${5 + (master['id'] as int) % 4}';
    }
    if (weekday == 6 && schedule.containsKey('sat')) {
      if (schedule['sat'] == 'выходной') return 'Выходной';
      return 'Свободных окон: ≈ ${3 + (master['id'] as int) % 3}';
    }
    if (weekday == 7 && schedule.containsKey('sun')) {
      if (schedule['sun'] == 'выходной') return 'Выходной';
      return 'Свободных окон: ≈ ${2 + (master['id'] as int) % 2}';
    }
    return 'Выходной';
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Запись на услугу')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    final filteredServices = _getFilteredServices();

    return Scaffold(
      appBar: AppBar(title: const Text('Запись на услугу')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildSectionTitle('1. Выберите питомца', Icons.pets),
            const SizedBox(height: 8),
            if (_pets.isEmpty)
              _buildEmptyCard('Нет питомцев. Добавьте в разделе "Мои питомцы".')
            else
              ..._pets.map((pet) => _buildSelectCard(
                    title: pet['name'] ?? '',
                    subtitle: '${pet['breed'] ?? ''} • ${pet['species'] == 'cat' ? 'Кошка' : 'Собака'}',
                    icon: pet['species'] == 'cat' ? '🐱' : '🐕',
                    isSelected: _selectedPet?['id'] == pet['id'],
                    onTap: () {
                      setState(() {
                        _selectedPet = (_selectedPet?['id'] == pet['id']) ? null : pet;
                        _selectedServiceIds.clear();
                      });
                    },
                  )),

            if (_selectedPet != null) ...[
              const SizedBox(height: 20),
              _buildSectionTitle('2. Выберите услуги', Icons.content_cut),
              Text(
                _selectedPet?['species'] == 'cat' ? '🐱 Услуги для кошек + общие' : '🐕 Услуги для собак + общие',
                style: const TextStyle(fontSize: 13, color: Colors.teal),
              ),
              const SizedBox(height: 8),
              if (filteredServices.isEmpty)
                _buildEmptyCard('Нет услуг для этого вида.')
              else
                ...filteredServices.map((service) => _buildSelectCard(
                      title: service['name'] ?? '',
                      subtitle: '${service['price']} ₽ • ${service['duration_minutes']} мин',
                      icon: '✂️',
                      isSelected: _selectedServiceIds.contains(service['id']),
                      onTap: () {
                        setState(() {
                          final id = service['id'] as int;
                          if (_selectedServiceIds.contains(id)) {
                            _selectedServiceIds.remove(id);
                          } else {
                            _selectedServiceIds.add(id);
                          }
                        });
                      },
                    )),
            ],

            const SizedBox(height: 20),
            _buildSectionTitle('3. Выберите мастера', Icons.person),
            const SizedBox(height: 8),
            ..._masters.map((master) {
              final isSelected = _selectedMaster?['id'] == master['id'];
              final schedule = _parseSchedule(master['work_schedule']);
              return Card(
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: BorderSide(color: isSelected ? Colors.teal : Colors.transparent, width: 2),
                ),
                margin: const EdgeInsets.only(bottom: 8),
                child: ExpansionTile(
                  leading: CircleAvatar(backgroundColor: Colors.teal.withValues(alpha: 0.1), child: const Icon(Icons.person, color: Colors.teal)),
                  title: Text(master['full_name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w500)),
                  subtitle: Text('Стаж ${master['experience_years'] ?? 0} лет'),
                  trailing: isSelected 
                      ? const Icon(Icons.check_circle, color: Colors.teal) 
                      : TextButton(onPressed: () => setState(() => _selectedMaster = master), child: const Text('Выбрать')),
                  children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        const Divider(),
                        if (master['description'] != null)
                          Text('📝 ${master['description']}', style: const TextStyle(fontSize: 13)),
                        const SizedBox(height: 8),
                        const Text('📅 График:', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                        if (schedule.isNotEmpty)
                          ...schedule.entries.map((e) => Text('• ${_dayLabel(e.key)}: ${e.value}', style: const TextStyle(fontSize: 13)))
                        else
                          const Text('Не указан', style: TextStyle(fontSize: 13)),
                        const SizedBox(height: 8),
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(color: Colors.orange.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                          child: Row(children: [
                            const Icon(Icons.event_available, size: 16, color: Colors.orange),
                            const SizedBox(width: 8),
                            Text(_getFreeSlots(master), style: const TextStyle(fontSize: 13)),
                          ]),
                        ),
                      ]),
                    ),
                  ],
                ),
              );
            }),

            const SizedBox(height: 20),
            _buildSectionTitle('4. Дата и время', Icons.calendar_today),
            const SizedBox(height: 8),
            Row(children: [
              Expanded(child: OutlinedButton.icon(onPressed: _selectDate, icon: const Icon(Icons.calendar_today), label: Text(_selectedDate != null ? DateFormat('dd.MM.yyyy').format(_selectedDate!) : 'Дата'))),
              const SizedBox(width: 12),
              Expanded(child: OutlinedButton.icon(onPressed: _selectTime, icon: const Icon(Icons.access_time), label: Text(_selectedTime != null ? _selectedTime!.format(context) : 'Время'))),
            ]),

            const SizedBox(height: 20),
            _buildSectionTitle('5. Комментарий', Icons.note),
            const SizedBox(height: 8),
            TextField(controller: _notesCtrl, decoration: const InputDecoration(hintText: 'Особые пожелания...', border: OutlineInputBorder()), maxLines: 2),

            const SizedBox(height: 32),
            SizedBox(width: double.infinity, child: ElevatedButton(
              onPressed: _isSubmitting ? null : _submit,
              child: _isSubmitting ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2)) : const Text('Записаться', style: TextStyle(fontSize: 18)),
            )),
          ],
        ),
      ),
    );
  }

  String _dayLabel(String key) {
    switch (key) {
      case 'mon_fri': return 'Пн-Пт';
      case 'sat': return 'Сб';
      case 'sun': return 'Вс';
      default: return key;
    }
  }

  Widget _buildSectionTitle(String title, IconData icon) => Row(children: [
    Icon(icon, color: Colors.teal, size: 20), const SizedBox(width: 8),
    Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
  ]);

  Widget _buildSelectCard({required String title, required String subtitle, required String icon, required bool isSelected, required VoidCallback onTap}) => Card(
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: isSelected ? Colors.teal : Colors.transparent, width: 2)),
    margin: const EdgeInsets.only(bottom: 8),
    child: ListTile(
      leading: Text(icon, style: const TextStyle(fontSize: 28)),
      title: Text(title, style: const TextStyle(fontWeight: FontWeight.w500)),
      subtitle: Text(subtitle, style: const TextStyle(fontSize: 12)),
      trailing: isSelected ? const Icon(Icons.check_circle, color: Colors.teal) : const Icon(Icons.circle_outlined),
      onTap: onTap,
    ),
  );

  Widget _buildEmptyCard(String text) => Card(
    child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [
      const Icon(Icons.info_outline, color: Colors.grey), const SizedBox(width: 12),
      Expanded(child: Text(text, style: const TextStyle(color: Colors.grey))),
    ])),
  );
}