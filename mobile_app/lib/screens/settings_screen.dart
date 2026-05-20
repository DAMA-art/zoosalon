import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../providers/theme_provider.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  String _avatarEmoji = '👤';
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();

  final List<String> _avatars = ['👤', '🐱', '🐕', '🐾', '🦊', '🐰', '🐹', '🐼', '🐨', '🦁'];

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadSettings() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _avatarEmoji = prefs.getString('avatar') ?? '👤';
      _nameCtrl.text = prefs.getString('user_name') ?? '';
      _phoneCtrl.text = prefs.getString('user_phone') ?? '';
    });
  }

  Future<void> _selectAvatar(String emoji) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('avatar', emoji);
    setState(() => _avatarEmoji = emoji);
  }

  Future<void> _saveProfile() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('user_name', _nameCtrl.text);
    await prefs.setString('user_phone', _phoneCtrl.text);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('✅ Данные сохранены'), backgroundColor: Colors.teal),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final themeProvider = Provider.of<ThemeProvider>(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Настройки')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Аватар', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            Center(
              child: CircleAvatar(
                radius: 50,
                backgroundColor: Colors.teal.withValues(alpha: 0.1),
                child: Text(_avatarEmoji, style: const TextStyle(fontSize: 40)),
              ),
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: _avatars.map((emoji) => GestureDetector(
                    onTap: () => _selectAvatar(emoji),
                    child: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: _avatarEmoji == emoji ? Colors.teal.withValues(alpha: 0.2) : Colors.grey.withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: _avatarEmoji == emoji ? Colors.teal : Colors.transparent, width: 2),
                      ),
                      child: Text(emoji, style: const TextStyle(fontSize: 28)),
                    ),
                  )).toList(),
            ),
            const SizedBox(height: 24),

            const Text('Данные профиля', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            TextField(controller: _nameCtrl, decoration: const InputDecoration(labelText: 'Имя', prefixIcon: Icon(Icons.person_outline))),
            const SizedBox(height: 12),
            TextField(controller: _phoneCtrl, decoration: const InputDecoration(labelText: 'Телефон', prefixIcon: Icon(Icons.phone_outlined))),
            const SizedBox(height: 12),
            SizedBox(width: double.infinity, child: ElevatedButton(onPressed: _saveProfile, child: const Text('Сохранить данные'))),
            const SizedBox(height: 24),

            const Text('Оформление', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            Card(
              child: SwitchListTile(
                title: const Text('Тёмная тема'),
                subtitle: const Text('Мгновенное переключение'),
                secondary: Icon(themeProvider.isDarkMode ? Icons.dark_mode : Icons.light_mode, color: Colors.teal),
                value: themeProvider.isDarkMode,
                onChanged: (value) => themeProvider.toggleTheme(value),
              ),
            ),
          ],
        ),
      ),
    );
  }
}