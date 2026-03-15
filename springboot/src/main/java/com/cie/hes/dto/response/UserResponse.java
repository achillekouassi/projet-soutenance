package com.cie.hes.dto.response;

import com.cie.hes.enums.Role;
import lombok.Builder;
import lombok.Data;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;

@Data
@Builder
public class UserResponse {
    private Long id;
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private String phoneNumber;
    private String matricule;
    private Role role;

    private boolean active; // Renommé de isActive à active

    private Instant lastLogin;
    private Instant createdAt;
    private String createdBy;
}