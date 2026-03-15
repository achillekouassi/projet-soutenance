package com.cie.hes.config;

import com.cie.hes.utils.CustomUserDetailsService;
import com.cie.hes.utils.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final CustomUserDetailsService userDetailsService;

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(auth -> auth
                        // ========== ENDPOINTS PUBLICS ==========
                        .requestMatchers("/api/v1/**").permitAll()
                        .requestMatchers("/api/auth/refresh").permitAll()
                        .requestMatchers("/ws/**").permitAll()
                        .requestMatchers("/api/public/**").permitAll()

                        // ========== ALERTES ==========
                        // GET - Tous les utilisateurs authentifiés peuvent voir les alertes
                        .requestMatchers(HttpMethod.GET, "/api/v1/alerts/**").hasAnyRole("ADMIN", "SUPERVISEUR", "OPERATEUR")
                        // PATCH - Seuls ADMIN et SUPERVISEUR peuvent acquitter les alertes
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/alerts/*/acknowledge").hasAnyRole("ADMIN", "SUPERVISEUR")
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/alerts/acknowledge-all").hasAnyRole("ADMIN", "SUPERVISEUR")

                        // ========== COMPTEURS ==========
                        // GET - Tous les utilisateurs authentifiés peuvent voir les compteurs
                        .requestMatchers(HttpMethod.GET, "/api/v1/meters/**").hasAnyRole("ADMIN", "SUPERVISEUR", "OPERATEUR")

                        // ========== RÉSEAU ==========
                        // GET - Tous les utilisateurs authentifiés peuvent voir les données réseau
                        .requestMatchers(HttpMethod.GET, "/api/v1/network/**").hasAnyRole("ADMIN", "SUPERVISEUR", "OPERATEUR")

                        // ========== TRANSFORMATEURS ==========
                        // GET - Tous les utilisateurs authentifiés peuvent voir les transformateurs
                        .requestMatchers(HttpMethod.GET, "/api/v1/transformers/**").hasAnyRole("ADMIN", "SUPERVISEUR", "OPERATEUR")

                        // ========== ADMINISTRATION ==========
                        // Routes réservées à l'ADMIN
                        .requestMatchers("/api/users/**").hasRole("ADMIN")
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        // ========== ROUTES SPÉCIFIQUES PAR RÔLE ==========
                        .requestMatchers("/api/superviseur/**").hasAnyRole("ADMIN", "SUPERVISEUR")
                        .requestMatchers("/api/operateur/**").hasAnyRole("ADMIN", "SUPERVISEUR", "OPERATEUR")

                        // Toutes les autres requêtes nécessitent une authentification
                        .anyRequest().authenticated()
                )
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .authenticationProvider(authenticationProvider())
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}