import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  static const String baseUrl = 'http://10.77.158.140:3000/api';
  
  String? _token;

  Future<String?> get token async {
    if (_token != null) return _token;
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString('auth_token');
    return _token;
  }

  Future<void> setToken(String? token) async {
    _token = token;
    final prefs = await SharedPreferences.getInstance();
    if (token != null) {
      await prefs.setString('auth_token', token);
    } else {
      await prefs.remove('auth_token');
    }
  }

  Future<Map<String, String>> get _headers async {
    final token = await this.token;
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  // ============ АВТОРИЗАЦИЯ ============
  
  Future<Map<String, dynamic>> login(String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'email': email, 'password': password}),
      ).timeout(const Duration(seconds: 15));
      
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        await setToken(data['token']);
        await _saveUserData(data['user']);
        return data;
      } else {
        throw Exception(json.decode(response.body)['error'] ?? 'Ошибка входа');
      }
    } catch (e) {
      if (e.toString().contains('SocketException') || e.toString().contains('TimeoutException')) {
        throw Exception('Не удалось подключиться к серверу. Проверьте интернет.');
      }
      rethrow;
    }
  }

  Future<Map<String, dynamic>> register(String email, String password, String phone, [String fullName = '']) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/register'),
      headers: {'Content-Type': 'application/json'},
      body: json.encode({
        'email': email,
        'password': password,
        'phone': phone,
        'full_name': fullName,
      }),
    ).timeout(const Duration(seconds: 15));
    
    if (response.statusCode == 201) return json.decode(response.body);
    throw Exception(json.decode(response.body)['error'] ?? 'Ошибка регистрации');
  }

  Future<void> _saveUserData(Map<String, dynamic> user) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('user_email', user['email'] ?? '');
    await prefs.setString('user_name', user['full_name'] ?? user['name'] ?? '');
    await prefs.setString('user_phone', user['phone'] ?? '');
    await prefs.setInt('user_id', user['id'] ?? 0);
  }

  Future<Map<String, String>> getUserData() async {
    final prefs = await SharedPreferences.getInstance();
    return {
      'email': prefs.getString('user_email') ?? '',
      'name': prefs.getString('user_name') ?? '',
      'phone': prefs.getString('user_phone') ?? '',
      'id': prefs.getInt('user_id')?.toString() ?? '',
    };
  }

  Future<int> getUserId() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getInt('user_id') ?? 0;
  }

  Future<void> logout() async {
    await setToken(null);
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
  }

  Future<bool> isAuthenticated() async {
    final token = await this.token;
    return token != null;
  }

  // ============ МАСТЕРА ============
  
  Future<List<dynamic>> getMasters() async {
    final response = await http.get(
      Uri.parse('$baseUrl/masters'),
      headers: await _headers,
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 200) return json.decode(response.body);
    throw Exception('Ошибка загрузки мастеров');
  }

  Future<Map<String, dynamic>> getMasterById(int id) async {
    final response = await http.get(
      Uri.parse('$baseUrl/masters/$id'),
      headers: await _headers,
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 200) return json.decode(response.body);
    throw Exception('Ошибка загрузки мастера');
  }

  // ============ УСЛУГИ ============
  
  Future<List<dynamic>> getServices({String? category, String? forSpecies}) async {
    String url = '$baseUrl/services?';
    if (category != null) url += 'category=$category&';
    if (forSpecies != null) url += 'for_species=$forSpecies&';
    final response = await http.get(
      Uri.parse(url),
      headers: await _headers,
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 200) return json.decode(response.body);
    throw Exception('Ошибка загрузки услуг');
  }

  // ============ ПИТОМЦЫ ============
  
  Future<List<dynamic>> getMyPets() async {
    final response = await http.get(
      Uri.parse('$baseUrl/pets/my'),
      headers: await _headers,
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 200) return json.decode(response.body);
    throw Exception('Ошибка загрузки питомцев');
  }

  Future<Map<String, dynamic>> addPet({
    required String name,
    String species = 'dog',
    String? breed,
    String? birthDate,
    String gender = 'unknown',
    double? weightKg,
    String characterDesc = '',
    String healthInfo = '',
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/pets'),
      headers: await _headers,
      body: json.encode({
        'name': name,
        'species': species,
        'breed': breed ?? '',
        'birth_date': birthDate,
        'gender': gender,
        'weight_kg': weightKg,
        'character_desc': characterDesc,
        'health_info': healthInfo,
      }),
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 201) return json.decode(response.body);
    throw Exception(json.decode(response.body)['error'] ?? 'Ошибка создания');
  }

  Future<Map<String, dynamic>> updatePet({
    required int id,
    required String name,
    String? breed,
    String? birthDate,
    String gender = 'unknown',
    double? weightKg,
    String characterDesc = '',
    String healthInfo = '',
  }) async {
    final response = await http.put(
      Uri.parse('$baseUrl/pets/$id'),
      headers: await _headers,
      body: json.encode({
        'name': name,
        'breed': breed ?? '',
        'birth_date': birthDate,
        'gender': gender,
        'weight_kg': weightKg,
        'character_desc': characterDesc,
        'health_info': healthInfo,
      }),
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 200) return json.decode(response.body);
    throw Exception('Ошибка обновления');
  }

  Future<void> deletePet(int id) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/pets/$id'),
      headers: await _headers,
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode != 200) throw Exception('Ошибка удаления');
  }

  // ============ ЗАПИСИ ============
  
  Future<List<dynamic>> getMyAppointments() async {
    final response = await http.get(
      Uri.parse('$baseUrl/appointments'),
      headers: await _headers,
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 200) return json.decode(response.body);
    throw Exception('Ошибка загрузки записей');
  }

  Future<Map<String, dynamic>> getAppointmentById(int id) async {
    final response = await http.get(
      Uri.parse('$baseUrl/appointments/$id'),
      headers: await _headers,
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 200) return json.decode(response.body);
    throw Exception('Ошибка загрузки записи');
  }

  Future<Map<String, dynamic>> createAppointment({
    required int petId,
    int? masterId,
    required String appointmentDate,
    List<int>? serviceIds,
    String notes = '',
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/appointments'),
      headers: await _headers,
      body: json.encode({
        'pet_id': petId,
        'master_id': masterId,
        'appointment_date': appointmentDate,
        'service_ids': serviceIds ?? [],
        'notes': notes,
      }),
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 201) return json.decode(response.body);
    throw Exception(json.decode(response.body)['error'] ?? 'Ошибка создания');
  }

  Future<Map<String, dynamic>> cancelAppointment(int id) async {
    final response = await http.patch(
      Uri.parse('$baseUrl/appointments/$id/cancel'),
      headers: await _headers,
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 200) return json.decode(response.body);
    throw Exception('Ошибка отмены');
  }

  Future<Map<String, dynamic>> addReview(int appointmentId, int rating, String comment) async {
    final response = await http.post(
      Uri.parse('$baseUrl/appointments/$appointmentId/review'),
      headers: await _headers,
      body: json.encode({'rating': rating, 'comment_text': comment}),
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 201) return json.decode(response.body);
    throw Exception(json.decode(response.body)['error'] ?? 'Ошибка');
  }

  // ============ УВЕДОМЛЕНИЯ ============
  
  Future<List<dynamic>> getNotifications() async {
    final response = await http.get(
      Uri.parse('$baseUrl/notifications'),
      headers: await _headers,
    ).timeout(const Duration(seconds: 15));
    if (response.statusCode == 200) return json.decode(response.body);
    throw Exception('Ошибка загрузки уведомлений');
  }

  Future<int> getUnreadCount() async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/notifications/unread-count'),
        headers: await _headers,
      ).timeout(const Duration(seconds: 10));
      if (response.statusCode == 200) {
        return json.decode(response.body)['unread_count'] ?? 0;
      }
      return 0;
    } catch (_) {
      return 0;
    }
  }
}