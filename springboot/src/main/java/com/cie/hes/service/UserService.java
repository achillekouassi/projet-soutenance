package com.cie.hes.service;


import com.cie.hes.dto.response.UserResponse;
import com.cie.hes.enums.Role;

import java.util.List;

public interface UserService {
    List<UserResponse> findAll();
    UserResponse findById(Long id);
    UserResponse findByUsername(String username);
    List<UserResponse> findByRole(Role role);
    UserResponse updateStatus(Long id, boolean isActive);
    UserResponse updateRole(Long id, Role role);
    void delete(Long id);
}
