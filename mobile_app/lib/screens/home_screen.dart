import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'masters_screen.dart';
import 'services_screen.dart';
import 'appointments_screen.dart';
import 'profile_screen.dart';
import 'notifications_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => HomeScreenState();
}

class HomeScreenState extends State<HomeScreen> {
  final ApiService _apiService = ApiService();
  List<dynamic> _masters = [];
  int _unreadCount = 0;

  int _currentIndex = 0;
  late final List<Widget> _screens;

  @override
  void initState() {
    super.initState();
    _screens = [
      _buildMainTab(),
      const ServicesScreen(),
      const AppointmentsScreen(),
      const ProfileScreen(),
    ];
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final results = await Future.wait([
        _apiService.getMasters(),
        _apiService.getUnreadCount(),
      ]);
      if (!mounted) return;
      setState(() {
        _masters = List<dynamic>.from(results[0] as List);
        _unreadCount = results[1] as int;
      });
    } catch (e) {
      // ignore
    }
  }

  void switchTab(int index) {
    setState(() => _currentIndex = index);
  }

  Widget _buildMainTab() {
    return RefreshIndicator(
      onRefresh: _loadData,
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  children: [
                    const Icon(Icons.pets, size: 60, color: Colors.teal),
                    const SizedBox(height: 12),
                    const Text('Добро пожаловать в Зоосалон!', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Colors.teal), textAlign: TextAlign.center),
                    const SizedBox(height: 8),
                    const Text('Профессиональный уход за вашими питомцами. Полный спектр услуг по грумингу собак и кошек.', style: TextStyle(fontSize: 14, color: Colors.grey), textAlign: TextAlign.center),
                    const SizedBox(height: 16),
                    Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
                      _buildStat('5+', 'лет опыта'),
                      _buildStat('17', 'услуг'),
                      _buildStat('5', 'мастеров'),
                      _buildStat('500+', 'клиентов'),
                    ]),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 20),
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              const Text('👨‍🔧 Наши мастера', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              TextButton(onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const MastersScreen())), child: const Text('Все')),
            ]),
            const SizedBox(height: 8),
            if (_masters.isEmpty)
              const Center(child: Padding(padding: EdgeInsets.all(20), child: CircularProgressIndicator()))
            else
              SizedBox(
                height: 170,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount: _masters.length > 4 ? 4 : _masters.length,
                  itemBuilder: (context, index) {
                    final m = _masters[index];
                    return GestureDetector(
                      onTap: () async {
                        final detail = await _apiService.getMasterById(m['id']);
                        if (!context.mounted) return;
                        Navigator.push(context, MaterialPageRoute(builder: (_) => MasterDetailScreen(master: detail)));
                      },
                      child: Container(
                        width: 150, margin: const EdgeInsets.only(right: 12),
                        child: Card(
                          child: Padding(
                            padding: const EdgeInsets.all(12),
                            child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                              CircleAvatar(radius: 30, backgroundColor: Colors.teal.withValues(alpha: 0.1), child: const Icon(Icons.person, color: Colors.teal)),
                              const SizedBox(height: 8),
                              Text(m['full_name'] ?? '', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12), textAlign: TextAlign.center, maxLines: 2, overflow: TextOverflow.ellipsis),
                              Text('Стаж ${m['experience_years'] ?? 0} лет', style: const TextStyle(fontSize: 11, color: Colors.grey)),
                            ]),
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            const SizedBox(height: 20),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const Text('📞 Контакты', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 12),
                  _buildContact(Icons.location_on, 'ул. Ленина, 123, Москва'),
                  _buildContact(Icons.phone, '+7 (999) 123-45-67'),
                  _buildContact(Icons.email, 'info@zoosalon.ru'),
                  _buildContact(Icons.access_time, 'Пн-Пт: 09:00-20:00, Сб: 10:00-16:00'),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStat(String value, String label) => Column(children: [
    Text(value, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Colors.teal)),
    Text(label, style: const TextStyle(fontSize: 12, color: Colors.grey)),
  ]);

  Widget _buildContact(IconData icon, String text) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 4),
    child: Row(children: [
      Icon(icon, size: 18, color: Colors.teal),
      const SizedBox(width: 8),
      Text(text, style: const TextStyle(fontSize: 14)),
    ]),
  );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Зоосалон'),
        actions: [
          Stack(
            children: [
              IconButton(
                icon: const Icon(Icons.notifications_outlined),
                onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsScreen())),
              ),
              if (_unreadCount > 0)
                Positioned(
                  right: 6, top: 6,
                  child: Container(
                    padding: const EdgeInsets.all(4),
                    decoration: const BoxDecoration(color: Colors.red, shape: BoxShape.circle),
                    child: Text('$_unreadCount', style: const TextStyle(fontSize: 10, color: Colors.white)),
                  ),
                ),
            ],
          ),
        ],
      ),
      body: IndexedStack(index: _currentIndex, children: _screens),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _currentIndex,
        onTap: switchTab,
        type: BottomNavigationBarType.fixed,
        selectedItemColor: Colors.teal,
        unselectedItemColor: Colors.grey,
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.home_outlined), activeIcon: Icon(Icons.home), label: 'Главная'),
          BottomNavigationBarItem(icon: Icon(Icons.content_cut_outlined), activeIcon: Icon(Icons.content_cut), label: 'Услуги'),
          BottomNavigationBarItem(icon: Icon(Icons.calendar_today_outlined), activeIcon: Icon(Icons.calendar_today), label: 'Записи'),
          BottomNavigationBarItem(icon: Icon(Icons.person_outline), activeIcon: Icon(Icons.person), label: 'Профиль'),
        ],
      ),
    );
  }
}