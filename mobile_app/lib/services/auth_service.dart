import 'package:flutter/material.dart';

class AuthService extends ChangeNotifier {
  bool _isAuthenticated = false;
  String? _token;
  Map<String, dynamic>? _userData;

  bool get isAuthenticated => _isAuthenticated;
  String? get token => _token;
  Map<String, dynamic>? get userData => _userData;

  Future<bool> login(String email, String password) async {
    try {
      // TODO: Подключить реальный API
      // final response = await http.post(
      //   Uri.parse('http://10.0.2.2:3000/api/auth/login'),
      //   body: json.encode({'email': email, 'password': password}),
      // );
      
      await Future.delayed(const Duration(seconds: 1));
      
      _isAuthenticated = true;
      _token = 'test_token_123';
      _userData = {
        'id': 1,
        'email': email,
        'name': 'Тестовый пользователь',
      };
      
      notifyListeners();
      return true;
    } catch (e) {
      print('Ошибка входа: $e');
      return false;
    }
  }

  void logout() {
    _isAuthenticated = false;
    _token = null;
    _userData = null;
    notifyListeners();
  }
}