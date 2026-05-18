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
  List<dynamic> _services = [];
  List<dynamic> _masters = [];
  
  dynamic _selectedPet;
  List<int> _selectedServiceIds = [];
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
        _pets = List<Map<String, dynamic>>.from(results[0].map((e) => Map<String, dynamic>.from(e)));
        _services = List<Map<String, dynamic>>.from(results[1].map((e) => Map<String, dynamic>.from(e)));
        _masters = List<Map<String, dynamic>>.from(results[2].map((e) => Map<String, dynamic>.from(e)));
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
    }
  }

  Future<void> _submit() async {
    if (_selectedPet == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Выберите питомца')));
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

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(appBar: AppBar(title: const Text('Запись на услугу')), body: const Center(child: CircularProgressIndicator()));
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Запись на услугу')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. Выбор питомца
            _buildSectionTitle('1. Выберите питомца', Icons.pets),
            const SizedBox(height: 8),
            if (_pets.isEmpty)
              _buildEmptyCard('Нет питомцев. Добавьте в разделе "Мои питомцы".')
            else
              ..._pets.map((pet) => _buildSelectCard(
                    title: pet['name'] ?? '',
                    subtitle: '${pet['breed'] ?? ''} • ${pet['age'] ?? '?'} лет',
                    icon: pet['species'] == 'cat' ? '🐱' : '🐕',
                    isSelected: _selectedPet?.id == pet['id'],
                    onTap: () => setState(() => _selectedPet = pet),
                  )),

            const SizedBox(height: 20),

            // 2. Выбор услуг
            _buildSectionTitle('2. Выберите услуги', Icons.content_cut),
            const SizedBox(height: 8),
            ..._services.map((service) => _buildSelectCard(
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

            const SizedBox(height: 20),

            // 3. Выбор мастера (опционально)
            _buildSectionTitle('3. Выберите мастера (необязательно)', Icons.person),
            const SizedBox(height: 8),
            ..._masters.map((master) => _buildSelectCard(
                  title: master['full_name'] ?? '',
                  subtitle: '${master['specialization'] ?? ''} • Стаж ${master['experience_years'] ?? 0} лет',
                  icon: '👨‍🔧',
                  isSelected: _selectedMaster?.id == master['id'],
                  onTap: () => setState(() => _selectedMaster = _selectedMaster?.id == master['id'] ? null : master),
                )),

            const SizedBox(height: 20),

            // 4. Дата и время
            _buildSectionTitle('4. Выберите дату и время', Icons.calendar_today),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () async {
                      final date = await showDatePicker(
                        context: context,
                        initialDate: DateTime.now().add(const Duration(days: 1)),
                        firstDate: DateTime.now(),
                        lastDate: DateTime.now().add(const Duration(days: 60)),
                      );
                      if (date != null) setState(() => _selectedDate = date);
                    },
                    icon: const Icon(Icons.calendar_today),
                    label: Text(_selectedDate != null ? DateFormat('dd.MM.yyyy').format(_selectedDate!) : 'Дата'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () async {
                      final time = await showTimePicker(
                        context: context,
                        initialTime: const TimeOfDay(hour: 10, minute: 0),
                      );
                      if (time != null) setState(() => _selectedTime = time);
                    },
                    icon: const Icon(Icons.access_time),
                    label: Text(_selectedTime != null ? _selectedTime!.format(context) : 'Время'),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 20),

            // 5. Заметка
            _buildSectionTitle('5. Комментарий к записи', Icons.note),
            const SizedBox(height: 8),
            TextField(
              controller: _notesCtrl,
              decoration: const InputDecoration(hintText: 'Особые пожелания...', border: OutlineInputBorder()),
              maxLines: 2,
            ),

            const SizedBox(height: 32),

            // Кнопка
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _isSubmitting ? null : _submit,
                child: _isSubmitting
                    ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : const Text('Записаться', style: TextStyle(fontSize: 18)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSectionTitle(String title, IconData icon) {
    return Row(
      children: [
        Icon(icon, color: Colors.teal, size: 20),
        const SizedBox(width: 8),
        Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
      ],
    );
  }

  Widget _buildSelectCard({required String title, required String subtitle, required String icon, required bool isSelected, required VoidCallback onTap}) {
    return Card(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: isSelected ? Colors.teal : Colors.transparent, width: 2),
      ),
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: Text(icon, style: const TextStyle(fontSize: 28)),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w500)),
        subtitle: Text(subtitle, style: const TextStyle(fontSize: 12)),
        trailing: isSelected ? const Icon(Icons.check_circle, color: Colors.teal) : const Icon(Icons.circle_outlined),
        onTap: onTap,
      ),
    );
  }

  Widget _buildEmptyCard(String text) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            const Icon(Icons.info_outline, color: Colors.grey),
            const SizedBox(width: 12),
            Expanded(child: Text(text, style: const TextStyle(color: Colors.grey))),
          ],
        ),
      ),
    );
  }
}