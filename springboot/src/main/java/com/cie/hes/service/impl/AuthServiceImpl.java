package com.cie.hes.service.impl;

import com.cie.hes.dto.request.LoginRequest;
import com.cie.hes.dto.request.RegisterRequest;
import com.cie.hes.dto.response.LoginResponse;
import com.cie.hes.entity.User;
import com.cie.hes.entity.SystemSettings;
import com.cie.hes.enums.Role;
import com.cie.hes.exception.ResourceNotFoundException;
import com.cie.hes.mapper.UserMapper;
import com.cie.hes.repository.UserRepository;
import com.cie.hes.repository.SystemSettingsRepository;
import com.cie.hes.service.AuthService;
import com.cie.hes.utils.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final UserMapper userMapper;
    private final SystemSettingsRepository settingsRepository;

    // Map pour stocker les tentatives de connexion (username -> nombre de tentatives)
    private final Map<String, Integer> loginAttempts = new ConcurrentHashMap<>();
    // Map pour stocker le timestamp de la dernière tentative
    private final Map<String, Instant> lastAttemptTime = new ConcurrentHashMap<>();

    @Override
    @Transactional
    public LoginResponse login(LoginRequest request) {
        log.info("Tentative de connexion pour l'utilisateur: {}", request.getUsername());

        SystemSettings settings = getSettings();

        // Vérifier les tentatives de connexion
        checkLoginAttempts(request.getUsername(), settings);

        try {
            // Authentifier l'utilisateur
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getUsername(),
                            request.getPassword()
                    )
            );

            SecurityContextHolder.getContext().setAuthentication(authentication);

            // Récupérer l'utilisateur
            User user = userRepository.findByUsername(request.getUsername())
                    .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", request.getUsername()));

            // Vérifier si le compte est actif
            if (!user.isActive()) {
                throw new IllegalStateException("Compte désactivé. Contactez l'administrateur.");
            }

            // Mettre à jour la dernière connexion
            user.setLastLogin(Instant.now());
            userRepository.save(user);

            // Réinitialiser les tentatives en cas de succès
            resetLoginAttempts(request.getUsername());

            // Générer le token
            String jwtToken = jwtService.generateToken(user);
            String refreshToken = jwtService.generateRefreshToken(user);

            log.info("✅ Connexion réussie pour: {}", request.getUsername());

            return buildLoginResponse(user, jwtToken, refreshToken);

        } catch (BadCredentialsException e) {
            // Incrémenter les tentatives en cas d'échec
            incrementLoginAttempts(request.getUsername());
            log.warn("❌ Échec de connexion pour: {} (tentative {}/{})",
                    request.getUsername(),
                    getCurrentAttempts(request.getUsername()),
                    settings.getMaxLoginAttempts());
            throw new BadCredentialsException("Nom d'utilisateur ou mot de passe incorrect");
        }
    }

    @Override
    @Transactional
    public LoginResponse register(RegisterRequest request) {
        log.info("Inscription d'un nouvel utilisateur: {}", request.getUsername());

        SystemSettings settings = getSettings();

        // Vérifier si l'utilisateur existe déjà
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new IllegalArgumentException("Nom d'utilisateur déjà utilisé");
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email déjà utilisé");
        }

        if (request.getMatricule() != null && userRepository.existsByMatricule(request.getMatricule())) {
            throw new IllegalArgumentException("Matricule déjà utilisé");
        }

        // Créer le nouvel utilisateur
        User user = userMapper.toEntity(request);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setActive(true);

        User savedUser = userRepository.save(user);
        log.info("✅ Utilisateur créé avec succès: {} avec le rôle {}", savedUser.getUsername(), savedUser.getRole());

        // Générer le token
        String jwtToken = jwtService.generateToken(savedUser);
        String refreshToken = jwtService.generateRefreshToken(savedUser);

        return buildLoginResponse(savedUser, jwtToken, refreshToken);
    }

    @Override
    public LoginResponse refreshToken(String refreshToken) {
        SystemSettings settings = getSettings();

        String username = jwtService.extractUsername(refreshToken);
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", username));

        if (jwtService.isTokenValid(refreshToken, user)) {
            String newToken = jwtService.generateToken(user);
            log.debug("Token rafraîchi pour: {}", username);
            return buildLoginResponse(user, newToken, refreshToken);
        }

        throw new IllegalArgumentException("Token de rafraîchissement invalide");
    }

    @Override
    public void logout(String token) {
        SecurityContextHolder.clearContext();
        log.info("Déconnexion réussie");
    }

    @Override
    @Transactional
    public void changePassword(String username, String oldPassword, String newPassword) {
        SystemSettings settings = getSettings();

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", username));

        // Vérifier l'ancien mot de passe
        if (!passwordEncoder.matches(oldPassword, user.getPassword())) {
            throw new IllegalArgumentException("Ancien mot de passe incorrect");
        }

        // Mettre à jour le mot de passe
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        log.info("Mot de passe changé pour l'utilisateur: {}", username);
    }

    private LoginResponse buildLoginResponse(User user, String accessToken, String refreshToken) {
        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresIn(jwtService.getExpirationTime())
                .user(userMapper.toResponse(user))
                .roles(new String[]{user.getRole().name()})
                .build();
    }

    private SystemSettings getSettings() {
        return settingsRepository.findAll()
                .stream()
                .findFirst()
                .orElseGet(() -> {
                    SystemSettings defaultSettings = new SystemSettings();
                    return settingsRepository.save(defaultSettings);
                });
    }

    private void checkLoginAttempts(String username, SystemSettings settings) {
        int attempts = getCurrentAttempts(username);
        Instant lastAttempt = lastAttemptTime.get(username);

        // Vérifier si le compte est temporairement bloqué
        if (attempts >= settings.getMaxLoginAttempts()) {
            if (lastAttempt != null) {
                long minutesSinceLastAttempt = java.time.Duration.between(lastAttempt, Instant.now()).toMinutes();
                if (minutesSinceLastAttempt < 15) { // Blocage de 15 minutes
                    throw new IllegalStateException("Compte temporairement bloqué. Réessayez plus tard.");
                } else {
                    // Réinitialiser après 15 minutes
                    resetLoginAttempts(username);
                }
            }
        }
    }

    private void incrementLoginAttempts(String username) {
        int current = getCurrentAttempts(username);
        loginAttempts.put(username, current + 1);
        lastAttemptTime.put(username, Instant.now());
    }

    private void resetLoginAttempts(String username) {
        loginAttempts.remove(username);
        lastAttemptTime.remove(username);
    }

    private int getCurrentAttempts(String username) {
        return loginAttempts.getOrDefault(username, 0);
    }
}