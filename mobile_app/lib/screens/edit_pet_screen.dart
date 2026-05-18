import 'package:flutter/material.dart';
import '../services/api_service.dart';

class EditPetScreen extends StatefulWidget {
  final Map<String, dynamic>? pet;

  const EditPetScreen({super.key, this.pet});

  @override
  State<EditPetScreen> createState() => _EditPetScreenState();
}

class _EditPetScreenState extends State<EditPetScreen> {
  final ApiService _apiService = ApiService();
  final _formKey = GlobalKey<FormState>();
  
  late TextEditingController _nameCtrl;
  late TextEditingController _breedCtrl;
  late TextEditingController _weightCtrl;
  late TextEditingController _characterCtrl;
  late TextEditingController _healthCtrl;
  
  String _species = 'dog';
  String _gender = 'unknown';
  DateTime? _birthDate;
  bool _isSaving = false;

  bool get _isEditing => widget.pet != null;

  @override
  void initState() {
    super.initState();
    final pet = widget.pet;
    _nameCtrl = TextEditingController(text: pet?['name'] ?? '');
    _breedCtrl = TextEditingController(text: pet?['breed'] ?? '');
    _weightCtrl = TextEditingController(text: pet?['weight_kg']?.toString() ?? '');
    _characterCtrl = TextEditingController(text: pet?['character_desc'] ?? '');
    _healthCtrl = TextEditingController(text: pet?['health_info'] ?? '');
    
    if (pet != null) {
      _species = pet['species'] ?? 'dog';
      _gender = pet['gender'] ?? 'unknown';
      if (pet['birth_date'] != null) {
        _birthDate = DateTime.tryParse(pet['birth_date'].toString().substring(0, 10));
      }
    }
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _breedCtrl.dispose();
    _weightCtrl.dispose();
    _characterCtrl.dispose();
    _healthCtrl.dispose();
    super.dispose();
  }

  Future<void> _selectDate() async {
    final date = await showDatePicker(
      context: context,
      initialDate: _birthDate ?? DateTime(2023),
      firstDate: DateTime(2010),
      lastDate: DateTime.now(),
    );
    if (date != null) setState(() => _birthDate = date);
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSaving = true);

    try {
      if (_isEditing) {
        await _apiService.updatePet(
          id: widget.pet!['id'],
          name: _nameCtrl.text.trim(),
          breed: _breedCtrl.text.trim(),
          birthDate: _birthDate?.toIso8601String().substring(0, 10),
          gender: _gender,
          weightKg: double.tryParse(_weightCtrl.text),
          characterDesc: _characterCtrl.text.trim(),
          healthInfo: _healthCtrl.text.trim(),
        );
      } else {
        await _apiService.addPet(
          name: _nameCtrl.text.trim(),
          species: _species,
          breed: _breedCtrl.text.trim(),
          birthDate: _birthDate?.toIso8601String().substring(0, 10),
          gender: _gender,
          weightKg: double.tryParse(_weightCtrl.text),
          characterDesc: _characterCtrl.text.trim(),
          healthInfo: _healthCtrl.text.trim(),
        );
      }

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(_isEditing ? 'Питомец обновлён' : 'Питомец добавлен'), backgroundColor: Colors.teal),
      );
      Navigator.pop(context, true);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'), backgroundColor: Colors.red));
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_isEditing ? 'Редактировать питомца' : 'Новый питомец')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              // Кличка
              TextFormField(
                controller: _nameCtrl,
                decoration: const InputDecoration(labelText: 'Кличка *', prefixIcon: Icon(Icons.pets)),
                validator: (v) => v == null || v.trim().isEmpty ? 'Введите кличку' : null,
              ),
              const SizedBox(height: 16),

              // Вид (только при создании)
              if (!_isEditing) ...[
                DropdownButtonFormField<String>(
                  value: _species,
                  decoration: const InputDecoration(labelText: 'Вид', prefixIcon: Icon(Icons.category)),
                  items: const [
                    DropdownMenuItem(value: 'dog', child: Text('🐕 Собака')),
                    DropdownMenuItem(value: 'cat', child: Text('🐱 Кошка')),
                    DropdownMenuItem(value: 'other', child: Text('🐾 Другое')),
                  ],
                  onChanged: (v) => setState(() => _species = v ?? 'dog'),
                ),
                const SizedBox(height: 16),
              ],

              // Порода
              TextFormField(
                controller: _breedCtrl,
                decoration: const InputDecoration(labelText: 'Порода', prefixIcon: Icon(Icons.bookmark_outline)),
              ),
              const SizedBox(height: 16),

              // Дата рождения
              InkWell(
                onTap: _selectDate,
                child: InputDecorator(
                  decoration: const InputDecoration(labelText: 'Дата рождения', prefixIcon: Icon(Icons.cake)),
                  child: Text(_birthDate != null
                      ? '${_birthDate!.day.toString().padLeft(2, '0')}.${_birthDate!.month.toString().padLeft(2, '0')}.${_birthDate!.year}'
                      : 'Выберите дату'),
                ),
              ),
              const SizedBox(height: 16),

              // Пол
              DropdownButtonFormField<String>(
                value: _gender,
                decoration: const InputDecoration(labelText: 'Пол', prefixIcon: Icon(Icons.male)),
                items: const [
                  DropdownMenuItem(value: 'male', child: Text('Мальчик')),
                  DropdownMenuItem(value: 'female', child: Text('Девочка')),
                  DropdownMenuItem(value: 'unknown', child: Text('Неизвестно')),
                ],
                onChanged: (v) => setState(() => _gender = v ?? 'unknown'),
              ),
              const SizedBox(height: 16),

              // Вес
              TextFormField(
                controller: _weightCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Вес (кг)', prefixIcon: Icon(Icons.monitor_weight_outlined)),
              ),
              const SizedBox(height: 16),

              // Характер
              TextFormField(
                controller: _characterCtrl,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Характер',
                  hintText: 'Опишите характер питомца...',
                  prefixIcon: Icon(Icons.psychology_outlined),
                ),
              ),
              const SizedBox(height: 16),

              // Здоровье
              TextFormField(
                controller: _healthCtrl,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Здоровье',
                  hintText: 'Особенности здоровья, аллергии...',
                  prefixIcon: Icon(Icons.health_and_safety_outlined),
                ),
              ),
              const SizedBox(height: 24),

              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _isSaving ? null : _save,
                  child: _isSaving
                      ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                      : Text(_isEditing ? 'Сохранить' : 'Добавить питомца', style: const TextStyle(fontSize: 16)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}