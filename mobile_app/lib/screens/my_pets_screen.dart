import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'edit_pet_screen.dart';

class MyPetsScreen extends StatefulWidget {
  const MyPetsScreen({super.key});

  @override
  State<MyPetsScreen> createState() => _MyPetsScreenState();
}

class _MyPetsScreenState extends State<MyPetsScreen> {
  final ApiService _apiService = ApiService();
  List<dynamic> _pets = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadPets();
  }

  Future<void> _loadPets() async {
    try {
      final pets = await _apiService.getMyPets();
      if (!mounted) return;
      setState(() {
        _pets = pets;
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
    }
  }

  Future<void> _deletePet(int id, String name) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Удалить питомца?'),
        content: Text('Вы уверены, что хотите удалить $name?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Отмена')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Удалить', style: TextStyle(color: Colors.red))),
        ],
      ),
    );

    if (confirm == true) {
      try {
        await _apiService.deletePet(id);
        _loadPets();
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Питомец удалён'), backgroundColor: Colors.teal));
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'), backgroundColor: Colors.red));
      }
    }
  }

  String _getPetIcon(String species, String gender) {
    if (species == 'cat') return '🐱';
    if (species == 'dog' && gender == 'male') return '🐕';
    if (species == 'dog' && gender == 'female') return '🐩';
    return '🐾';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Мои питомцы')),
      floatingActionButton: FloatingActionButton(
        onPressed: () async {
          final result = await Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const EditPetScreen()),
          );
          if (result == true) _loadPets();
        },
        backgroundColor: Colors.teal,
        child: const Icon(Icons.add),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _pets.isEmpty
              ? const Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.pets, size: 80, color: Colors.grey),
                      SizedBox(height: 16),
                      Text('У вас пока нет питомцев', style: TextStyle(fontSize: 18)),
                      SizedBox(height: 8),
                      Text('Нажмите + чтобы добавить', style: TextStyle(color: Colors.grey)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _loadPets,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _pets.length,
                    itemBuilder: (context, index) {
                      final pet = _pets[index];
                      final name = pet['name'] ?? '';
                      final species = pet['species'] ?? 'dog';
                      final gender = pet['gender'] ?? 'unknown';
                      final breed = pet['breed'] ?? '';
                      final age = pet['age'];
                      final birthDate = pet['birth_date'];
                      final character = pet['character_desc'] ?? '';
                      final health = pet['health_info'] ?? '';
                      final weight = pet['weight_kg'];
                      final petId = pet['id'];

                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Container(
                                    width: 60,
                                    height: 60,
                                    decoration: BoxDecoration(
                                      color: Colors.teal.withValues(alpha: 0.1),
                                      borderRadius: BorderRadius.circular(30),
                                    ),
                                    child: Center(
                                      child: Text(_getPetIcon(species, gender), style: const TextStyle(fontSize: 30)),
                                    ),
                                  ),
                                  const SizedBox(width: 16),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                                        if (breed.isNotEmpty)
                                          Text('$breed • ${species == 'dog' ? 'Собака' : species == 'cat' ? 'Кошка' : 'Другое'}',
                                              style: const TextStyle(color: Colors.grey)),
                                        if (birthDate != null)
                                          Text('🎂 ${birthDate.toString().substring(0, 10)}', style: const TextStyle(color: Colors.grey)),
                                        if (age != null)
                                          Text('Возраст: $age ${_getAgeWord(age)}', style: const TextStyle(color: Colors.grey)),
                                      ],
                                    ),
                                  ),
                                  PopupMenuButton(
                                    itemBuilder: (ctx) => [
                                      PopupMenuItem(
                                        child: const Text('Редактировать'),
                                        onTap: () async {
                                          await Future.delayed(const Duration(milliseconds: 100));
                                          if (!ctx.mounted) return;
                                          final result = await Navigator.push(
                                            context,
                                            MaterialPageRoute(builder: (_) => EditPetScreen(pet: pet)),
                                          );
                                          if (result == true) _loadPets();
                                        },
                                      ),
                                      PopupMenuItem(
                                        child: const Text('Удалить', style: TextStyle(color: Colors.red)),
                                        onTap: () => _deletePet(petId, name),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                              if (character.isNotEmpty) ...[
                                const SizedBox(height: 8),
                                const Divider(),
                                _buildInfoSection('😊 Характер', character),
                              ],
                              if (health.isNotEmpty) ...[
                                const SizedBox(height: 4),
                                _buildInfoSection('🏥 Здоровье', health),
                              ],
                              if (weight != null) ...[
                                const SizedBox(height: 4),
                                _buildInfoSection('⚖️ Вес', '$weight кг'),
                              ],
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
    );
  }

  Widget _buildInfoSection(String title, String content) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('$title: ', style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 13)),
          Expanded(child: Text(content, style: const TextStyle(fontSize: 13, color: Colors.grey))),
        ],
      ),
    );
  }

  String _getAgeWord(int age) {
    if (age % 10 == 1 && age % 100 != 11) return 'год';
    if ([2, 3, 4].contains(age % 10) && ![12, 13, 14].contains(age % 100)) return 'года';
    return 'лет';
  }
}