package com.beneficio.backend.config;

import java.io.IOException;
import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.beneficio.backend.repository.UsuarioRepository;
import com.beneficio.backend.security.SesionAuthFilter;
import com.beneficio.backend.security.TokenSesionService;

import jakarta.servlet.http.HttpServletResponse;

@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuracion = new CorsConfiguration();
        configuracion.setAllowedOriginPatterns(List.of("*"));
        configuracion.setAllowedMethods(
                List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuracion.setAllowedHeaders(List.of("*"));
        configuracion.setExposedHeaders(List.of("Authorization"));
        configuracion.setAllowCredentials(false);
        configuracion.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource fuente = new UrlBasedCorsConfigurationSource();
        fuente.registerCorsConfiguration("/**", configuracion);

        return fuente;
    }

    @Bean
    public SecurityFilterChain filterChain(
            HttpSecurity http,
            TokenSesionService tokenSesionService,
            UsuarioRepository usuarioRepository) throws Exception {

        http
            .cors(Customizer.withDefaults())
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sesion -> sesion
                    .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth

                // Público
                .requestMatchers("/auth/login").permitAll()
                .requestMatchers("/error").permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                // Solo el dueño
                .requestMatchers("/usuarios/**", "/sesiones/**").hasRole("DUENO")

                // Consultas necesarias para la recepción
                .requestMatchers(HttpMethod.GET,
                        "/productores/**",
                        "/cafetales/**",
                        "/empleados/**").hasAnyRole(
                                "DUENO", "ADMINISTRADOR", "RECEPCIONISTA")

                .requestMatchers(HttpMethod.GET, "/recepciones/**").hasAnyRole(
                        "DUENO", "ADMINISTRADOR", "RECEPCIONISTA")

                // La recepción puede registrar, pero solo dueño/administrador cancelan
                .requestMatchers(HttpMethod.PUT, "/recepciones/*/cancelar")
                        .hasAnyRole("DUENO", "ADMINISTRADOR")

                .requestMatchers(HttpMethod.DELETE, "/recepciones/**").hasAnyRole(
                        "DUENO", "ADMINISTRADOR")

                .requestMatchers("/recepciones/**").hasAnyRole(
                        "DUENO", "ADMINISTRADOR", "RECEPCIONISTA")

                // La recepción consulta la calidad de los lotes
                .requestMatchers(HttpMethod.GET, "/calidad/**").hasAnyRole(
                        "DUENO", "ADMINISTRADOR", "RECEPCIONISTA")

                // Escritura de catálogos y módulos operativos
                .requestMatchers("/productores/**",
                        "/cafetales/**",
                        "/empleados/**").hasAnyRole("DUENO", "ADMINISTRADOR")

                .requestMatchers("/calidad/**",
                        "/lotes/**",
                        "/procesos/**",
                        "/inventario/**",
                        "/ventas/**",
                        "/precios/**",
                        "/presentaciones/**",
                        "/compradores/**").hasAnyRole("DUENO", "ADMINISTRADOR")

                .requestMatchers("/reportes/**").hasRole("DUENO")

                .anyRequest().authenticated())
            .exceptionHandling(excepciones -> excepciones
                    .authenticationEntryPoint((request, response, ex) ->
                            escribirJson(response, 401,
                                    "NO_AUTENTICADO",
                                    "Inicia sesión para continuar."))
                    .accessDeniedHandler((request, response, ex) ->
                            escribirJson(response, 403,
                                    "SIN_PERMISO",
                                    "No tienes permiso para esta acción.")))
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable());

        http.addFilterBefore(
                new SesionAuthFilter(tokenSesionService, usuarioRepository),
                UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    private static void escribirJson(
            HttpServletResponse response,
            int estado,
            String codigo,
            String mensaje) throws IOException {

        response.setStatus(estado);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(
                "{\"codigo\":\"" + codigo + "\",\"mensaje\":\"" + mensaje + "\"}");
    }
}
