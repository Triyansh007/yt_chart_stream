// lib/network/api_client.dart

import 'package:dio/dio.dart';
import '../core/constants/app_config.dart';

class ApiClient {
  final Dio _dio;

  ApiClient._internal(this._dio);

  factory ApiClient.create({String? baseUrl}) {
    final dio = Dio(
      BaseOptions(baseUrl: baseUrl ?? AppConfig.apiBaseUrl, connectTimeout: 5000, receiveTimeout: 5000),
    );
    // Add basic interceptors for logging and errors (expand later)
    dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) {
        // Add headers, auth injection point
        options.headers['Accept'] = 'application/json';
        return handler.next(options);
      },
      onResponse: (response, handler) {
        return handler.next(response);
      },
      onError: (err, handler) {
        return handler.next(err);
      },
    ));
    return ApiClient._internal(dio);
  }

  Dio get client => _dio;

  Future<Response> get(String path, {Map<String, dynamic>? queryParameters}) {
    return _dio.get(path, queryParameters: queryParameters);
  }

  Future<Response> post(String path, {dynamic data}) {
    return _dio.post(path, data: data);
  }

  // More wrapper methods (put, delete) can be added here.
}