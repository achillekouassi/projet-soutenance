package com.cie.hes.service.impl;

import com.cie.hes.dto.response.UserResponse;
import com.cie.hes.entity.User;
import com.cie.hes.entity.SystemSettings;
import com.cie.hes.enums.Role;
import com.cie.hes.exception.ResourceNotFoundException;
import com.cie.hes.mapper.UserMapper;
import com.cie.hes.repository.UserRepository;
import com.cie.hes.repository.SystemSettingsRepository;
import com.cie.hes.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final SystemSettingsRepository settingsRepository;

    @Override
    public List<UserResponse> findAll() {
        log.info("Récupération de tous les utilisateurs");
        return userRepository.findAll().stream()
                .map(user -> {
                    UserResponse response = userMapper.toResponse(user);
                    // Vérifier si l'utilisateur est inactif depuis longtemps
                    checkUserInactivity(user);
                    return response;
                })
                .toList();
    }

    @Override
    public UserResponse findById(Long id) {
        log.info("Récupération de l'utilisateur avec l'ID: {}", id);
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", id.toString()));

        checkUserInactivity(user);
        return userMapper.toResponse(user);
    }

    @Override
    public UserResponse findByUsername(String username) {
        log.info("Récupération de l'utilisateur avec le username: {}", username);
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", username));

        checkUserInactivity(user);
        return userMapper.toResponse(user);
    }

    @Override
    public List<UserResponse> findByRole(Role role) {
        log.info("Récupération des utilisateurs avec le rôle: {}", role);
        return userRepository.findByRole(role).stream()
                .map(user -> {
                    checkUserInactivity(user);
                    return userMapper.toResponse(user);
                })
                .toList();
    }

    @Override
    @Transactional
    public UserResponse updateStatus(Long id, boolean isActive) {
        log.info("Mise à jour du statut de l'utilisateur {}: {}", id, isActive);

        SystemSettings settings = getSettings();

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", id.toString()));

        user.setActive(isActive);

        if (!isActive) {
            log.warn("🔒 Utilisateur {} désactivé par l'administrateur", user.getUsername());
        } else {
            log.info("🔓 Utilisateur {} réactivé", user.getUsername());
        }

        return userMapper.toResponse(userRepository.save(user));
    }

    @Override
    @Transactional
    public UserResponse updateRole(Long id, Role role) {
        log.info("Mise à jour du rôle de l'utilisateur {}: {}", id, role);

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", id.toString()));

        Role oldRole = user.getRole();
        user.setRole(role);

        log.info("🔄 Rôle de l'utilisateur {} changé: {} -> {}",
                user.getUsername(), oldRole, role);

        return userMapper.toResponse(userRepository.save(user));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        log.info("Suppression de l'utilisateur avec l'ID: {}", id);

        SystemSettings settings = getSettings();

        if (!userRepository.existsById(id)) {
            throw new ResourceNotFoundException("Utilisateur", id.toString());
        }

        // Option 1: Suppression physique
        // userRepository.deleteById(id);

        // Option 2: Désactivation uniquement (recommandé)
        User user = userRepository.findById(id).get();
        user.setActive(false);
        userRepository.save(user);

        log.warn("🗑️ Utilisateur {} désactivé (suppression logique)", user.getUsername());
    }

    /**
     * Vérifie si l'utilisateur est inactif depuis trop longtemps
     */
    private void checkUserInactivity(User user) {
        SystemSettings settings = getSettings();

        if (user.getLastLogin() != null) {
            long daysSinceLastLogin = ChronoUnit.DAYS.between(user.getLastLogin(), Instant.now());

            if (daysSinceLastLogin > 30) {
                log.info("📅 Utilisateur {} inactif depuis {} jours",
                        user.getUsername(), daysSinceLastLogin);
            }

            // Vérifier le timeout de session
            if (daysSinceLastLogin > settings.getSessionTimeout() / 1440) { // Conversion minutes en jours
                log.debug("⚠️ Session de l'utilisateur {} expirée", user.getUsername());
            }
        }
    }

    /**
     * Nettoie les utilisateurs inactifs (à appeler périodiquement)
     */
    @Transactional
    public void cleanupInactiveUsers() {
        SystemSettings settings = getSettings();

        Instant cutoff = Instant.now().minus(settings.getDataRetentionDays(), ChronoUnit.DAYS);

        List<User> inactiveUsers = userRepository.findAll().stream()
                .filter(user -> user.getLastLogin() != null)
                .filter(user -> user.getLastLogin().isBefore(cutoff))
                .filter(User::isActive)
                .toList();

        for (User user : inactiveUsers) {
            user.setActive(false);
            userRepository.save(user);
            log.info("🧹 Utilisateur {} désactivé pour inactivité", user.getUsername());
        }

        log.info("✅ Nettoyage terminé: {} utilisateurs désactivés", inactiveUsers.size());
    }

    /**
     * Statistiques sur les utilisateurs
     */
    public UserStats getUserStats() {
        SystemSettings settings = getSettings();

        long total = userRepository.count();
        long active = userRepository.findAll().stream().filter(User::isActive).count();
        long admin = userRepository.findByRole(Role.ROLE_ADMIN).size();
        long superviseur = userRepository.findByRole(Role.ROLE_SUPERVISEUR).size();
        long operateur = userRepository.findByRole(Role.ROLE_OPERATEUR).size();

        long neverLoggedIn = userRepository.findAll().stream()
                .filter(u -> u.getLastLogin() == null)
                .count();

        return new UserStats(total, active, admin, superviseur, operateur, neverLoggedIn);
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

    /**
     * Classe interne pour les statistiques utilisateurs
     */
    @lombok.Data
    @lombok.AllArgsConstructor
    public static class UserStats {
        private long total;
        private long active;
        private long adminCount;
        private long superviseurCount;
        private long operateurCount;
        private long neverLoggedIn;

        public double getActivationRate() {
            return total > 0 ? (active * 100.0 / total) : 0;
        }
    }
}