package com.beneficio.backend.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.beneficio.backend.exception.ApiException;
import com.beneficio.backend.model.SesionUsuario;
import com.beneficio.backend.model.Usuario;
import com.beneficio.backend.repository.SesionUsuarioRepository;

@Service
public class TokenSesionService {

    public record SesionCreada(SesionUsuario sesion, String token) {
    }

    private final SesionUsuarioRepository sesionRepository;
    private final int minutosInactividad;
    private final SecureRandom random = new SecureRandom();

    public TokenSesionService(
            SesionUsuarioRepository sesionRepository,
            @Value("${app.sesion.minutos-inactividad:30}") int minutosInactividad) {

        this.sesionRepository = sesionRepository;
        this.minutosInactividad = minutosInactividad;
    }

    @Transactional
    public SesionCreada crear(Usuario usuario, String ip, String userAgent) {

        cerrarExpiradasDe(usuario.getIdUsuario());

        Optional<SesionUsuario> activa = sesionRepository
                .findFirstByIdUsuarioAndActivaTrue(usuario.getIdUsuario());

        if (activa.isPresent()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "SESION_ACTIVA",
                    "Esta cuenta ya tiene una sesión activa.");
        }

        String token = generarToken();
        LocalDateTime ahora = LocalDateTime.now();

        SesionUsuario sesion = new SesionUsuario();
        sesion.setIdUsuario(usuario.getIdUsuario());
        sesion.setTokenHash(hash(token));
        sesion.setFechaInicio(ahora);
        sesion.setUltimaActividad(ahora);
        sesion.setIp(recortar(ip, 64));
        sesion.setUserAgent(recortar(userAgent, 400));
        sesion.setActiva(true);

        try {
            sesionRepository.saveAndFlush(sesion);
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "SESION_ACTIVA",
                    "Esta cuenta ya tiene una sesión activa.");
        }

        return new SesionCreada(sesion, token);
    }

    @Transactional
    public Optional<SesionUsuario> sesionActiva(Long idUsuario) {

        Optional<SesionUsuario> activa = sesionRepository
                .findFirstByIdUsuarioAndActivaTrue(idUsuario);

        if (activa.isPresent() && expirada(activa.get())) {
            cerrar(activa.get(), "EXPIRADA", null);
            return Optional.empty();
        }

        return activa;
    }

    /**
     * Valida el token y actualiza la última actividad como máximo una vez por
     * minuto para no escribir en cada petición.
     */
    @Transactional
    public Optional<SesionUsuario> validar(String token) {
        return validar(token, true);
    }

    /**
     * Valida el token sin renovar la última actividad. Se usa para el chequeo
     * periódico del cliente: una pestaña abierta pero inactiva debe expirar.
     */
    @Transactional
    public Optional<SesionUsuario> validarSinActividad(String token) {
        return validar(token, false);
    }

    private Optional<SesionUsuario> validar(String token, boolean tocarActividad) {

        if (token == null || token.isBlank()) {
            return Optional.empty();
        }

        Optional<SesionUsuario> encontrada = sesionRepository
                .findByTokenHashAndActivaTrue(hash(token));

        if (encontrada.isEmpty()) {
            return Optional.empty();
        }

        SesionUsuario sesion = encontrada.get();

        if (expirada(sesion)) {
            cerrar(sesion, "EXPIRADA", null);
            return Optional.empty();
        }

        if (tocarActividad) {
            LocalDateTime ahora = LocalDateTime.now();

            if (sesion.getUltimaActividad() == null
                    || sesion.getUltimaActividad().isBefore(ahora.minusSeconds(60))) {

                sesion.setUltimaActividad(ahora);
                sesionRepository.save(sesion);
            }
        }

        return Optional.of(sesion);
    }

    @Transactional
    public void cerrar(SesionUsuario sesion, String motivo, Long cerradaPor) {

        if (sesion == null || !Boolean.TRUE.equals(sesion.getActiva())) {
            return;
        }

        sesion.setActiva(false);
        sesion.setFechaCierre(LocalDateTime.now());
        sesion.setMotivoCierre(motivo);
        sesion.setCerradaPor(cerradaPor);
        sesionRepository.save(sesion);
    }

    @Transactional
    public void cerrarPorId(Long idSesion, String motivo, Long cerradaPor) {

        sesionRepository.findById(idSesion)
                .ifPresent(sesion -> cerrar(sesion, motivo, cerradaPor));
    }

    @Transactional
    public void cerrarTodasDeUsuario(Long idUsuario, String motivo, Long cerradaPor) {

        sesionRepository.cerrarTodasDeUsuario(
                idUsuario,
                LocalDateTime.now(),
                motivo,
                cerradaPor);
    }

    @Scheduled(fixedDelay = 300_000L, initialDelay = 60_000L)
    @Transactional
    public void cerrarExpiradas() {

        LocalDateTime ahora = LocalDateTime.now();

        sesionRepository.cerrarExpiradas(
                ahora.minusMinutes(minutosInactividad),
                ahora,
                "EXPIRADA");
    }

    private void cerrarExpiradasDe(Long idUsuario) {

        sesionRepository.findFirstByIdUsuarioAndActivaTrue(idUsuario)
                .filter(this::expirada)
                .ifPresent(sesion -> cerrar(sesion, "EXPIRADA", null));
    }

    private boolean expirada(SesionUsuario sesion) {

        return sesion.getUltimaActividad() == null
                || sesion.getUltimaActividad()
                        .isBefore(LocalDateTime.now().minusMinutes(minutosInactividad));
    }

    private String generarToken() {

        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hash(String token) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            StringBuilder resultado = new StringBuilder(hash.length * 2);

            for (byte b : hash) {
                resultado.append(String.format("%02x", b));
            }

            return resultado.toString();

        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("No se pudo calcular el hash del token", ex);
        }
    }

    private String recortar(String valor, int maximo) {

        if (valor == null) {
            return null;
        }

        String limpio = valor.trim();
        return limpio.length() <= maximo ? limpio : limpio.substring(0, maximo);
    }
}
