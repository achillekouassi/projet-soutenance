package com.cie.hes.service;

import com.cie.hes.dto.request.LoginRequest;
import com.cie.hes.dto.request.RegisterRequest;
import com.cie.hes.dto.response.LoginResponse;

public interface AuthService {
    LoginResponse login(LoginRequest request);
    LoginResponse register(RegisterRequest request);
    LoginResponse refreshToken(String refreshToken);
    void logout(String token);
    void changePassword(String username, String oldPassword, String newPassword);
}
