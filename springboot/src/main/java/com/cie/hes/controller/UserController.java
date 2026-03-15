package com.cie.hes.controller;


import com.cie.hes.dto.response.UserResponse;
import com.cie.hes.enums.Role;
import com.cie.hes.generic.ApiResponse;
import com.cie.hes.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Slf4j
public class UserController {

    private final UserService userService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers() {
        log.info("GET /users - Récupération de tous les utilisateurs");
        List<UserResponse> users = userService.findAll();
        return ResponseEntity.ok(ApiResponse.ok(users));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(@PathVariable Long id) {
        log.info("GET /users/{} - Récupération de l'utilisateur", id);
        UserResponse user = userService.findById(id);
        return ResponseEntity.ok(ApiResponse.ok(user));
    }

    @GetMapping("/username/{username}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> getUserByUsername(@PathVariable String username) {
        log.info("GET /users/username/{} - Récupération de l'utilisateur", username);
        UserResponse user = userService.findByUsername(username);
        return ResponseEntity.ok(ApiResponse.ok(user));
    }

    @GetMapping("/role/{role}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getUsersByRole(@PathVariable Role role) {
        log.info("GET /users/role/{} - Récupération des utilisateurs par rôle", role);
        List<UserResponse> users = userService.findByRole(role);
        return ResponseEntity.ok(ApiResponse.ok(users));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserStatus(
            @PathVariable Long id,
            @RequestParam boolean active) {
        log.info("PUT /users/{}/status - Mise à jour du statut: {}", id, active);
        UserResponse user = userService.updateStatus(id, active);
        return ResponseEntity.ok(ApiResponse.ok(user, "Statut utilisateur mis à jour"));
    }

    @PutMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserRole(
            @PathVariable Long id,
            @RequestParam Role role) {
        log.info("PUT /users/{}/role - Mise à jour du rôle: {}", id, role);
        UserResponse user = userService.updateRole(id, role);
        return ResponseEntity.ok(ApiResponse.ok(user, "Rôle utilisateur mis à jour"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteUser(@PathVariable Long id) {
        log.info("DELETE /users/{} - Suppression de l'utilisateur", id);
        userService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Utilisateur supprimé avec succès"));
    }
}
