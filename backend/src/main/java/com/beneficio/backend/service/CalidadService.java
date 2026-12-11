package com.beneficio.backend.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.beneficio.backend.dto.CalidadDetalleDTO;
import com.beneficio.backend.dto.CalidadEtapaDTO;
import com.beneficio.backend.dto.CalidadLoteDTO;
import com.beneficio.backend.dto.EvaluacionCalidadDTO;
import com.beneficio.backend.model.CalidadCafe;
import com.beneficio.backend.model.EtapaCalidad;
import com.beneficio.backend.model.EvaluacionCalidad;
import com.beneficio.backend.model.Lote;
import com.beneficio.backend.model.Recepcion;
import com.beneficio.backend.model.Usuario;
import com.beneficio.backend.repository.EvaluacionCalidadRepository;
import com.beneficio.backend.repository.LoteRepository;
import com.beneficio.backend.repository.UsuarioRepository;

@Service
public class CalidadService {

    public static final String PENDIENTE = "PENDIENTE";
    public static final String SIN_EVALUAR = "SIN_EVALUAR";
    public static final String COMPLETA = "COMPLETA";

    private final EvaluacionCalidadRepository evaluacionRepository;
    private final LoteRepository loteRepository;
    private final UsuarioRepository usuarioRepository;

    public CalidadService(
            EvaluacionCalidadRepository evaluacionRepository,
            LoteRepository loteRepository,
            UsuarioRepository usuarioRepository) {

        this.evaluacionRepository = evaluacionRepository;
        this.loteRepository = loteRepository;
        this.usuarioRepository = usuarioRepository;
    }

    // =================================================================
    // MATRIZ DE DECISIÓN
    // =================================================================

    /**
     * Cereza, Pergamino y Oro deben existir. ORO REGULAR siempre deja el
     * lote en REGULAR. Con ORO BUENA basta que CEREZA o PERGAMINO sea BUENA.
     */
    public static CalidadCafe calcularCalidadFinal(
            CalidadCafe cereza,
            CalidadCafe pergamino,
            CalidadCafe oro) {

        if (cereza == null || pergamino == null || oro == null) {
            return null;
        }

        if (oro == CalidadCafe.REGULAR) {
            return CalidadCafe.REGULAR;
        }

        if (cereza == CalidadCafe.BUENA || pergamino == CalidadCafe.BUENA) {
            return CalidadCafe.BUENA;
        }

        return CalidadCafe.REGULAR;
    }

    // =================================================================
    // REGISTRO
    // =================================================================

    @Transactional
    public CalidadLoteDTO registrar(
            Long idLote,
            EtapaCalidad etapa,
            CalidadCafe calificacion,
            Long idUsuario,
            String observaciones) {

        Lote lote = loteRepository.findByIdForUpdate(idLote)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Lote no encontrado"));

        return registrarEnLote(lote, etapa, calificacion, idUsuario, observaciones);
    }

    /**
     * Registra una evaluación sobre un lote ya administrado por la
     * transacción actual. Se usa desde Recepción y Procesos.
     */
    @Transactional
    public CalidadLoteDTO registrarEnLote(
            Lote lote,
            EtapaCalidad etapa,
            CalidadCafe calificacion,
            Long idUsuario,
            String observaciones) {

        validar(lote, etapa, calificacion);

        Long usuarioId = resolverUsuarioId(lote, idUsuario);
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Usuario no encontrado"));

        EvaluacionCalidad ultima = evaluacionRepository
                .findFirstByLoteIdLoteAndEtapaOrderByFechaHoraDescIdEvaluacionDesc(
                        lote.getIdLote(), etapa)
                .orElse(null);

        // Idempotencia: no duplicar la misma calificación vigente.
        if (ultima != null && ultima.getCalificacion() == calificacion) {
            return resumenDe(lote);
        }

        EvaluacionCalidad evaluacion = new EvaluacionCalidad();
        evaluacion.setLote(lote);
        evaluacion.setEtapa(etapa);
        evaluacion.setCalificacion(calificacion);
        evaluacion.setFechaHora(LocalDateTime.now());
        evaluacion.setUsuario(usuario);
        evaluacion.setObservaciones(normalizarObservaciones(observaciones));

        evaluacionRepository.save(evaluacion);

        return resumenDe(lote);
    }

    // =================================================================
    // CONSULTAS
    // =================================================================

    @Transactional(readOnly = true)
    public CalidadDetalleDTO detalle(Long idLote) {

        Lote lote = loteRepository.findById(idLote)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Lote no encontrado"));

        List<EvaluacionCalidad> historial = evaluacionRepository.historialDeLote(idLote);

        return new CalidadDetalleDTO(
                resumenDesdeHistorial(lote, historial),
                historial.stream().map(this::toEvaluacionDTO).toList());
    }

    @Transactional(readOnly = true)
    public CalidadLoteDTO resumenDe(Lote lote) {
        return resumenDesdeHistorial(
                lote,
                evaluacionRepository.historialDeLote(lote.getIdLote()));
    }

    @Transactional(readOnly = true)
    public Map<Long, CalidadLoteDTO> resumenesPorLote() {

        Map<Long, List<EvaluacionCalidad>> porLote = new HashMap<>();

        for (EvaluacionCalidad evaluacion : evaluacionRepository.findAllConDetalle()) {
            porLote.computeIfAbsent(
                    evaluacion.getLote().getIdLote(),
                    clave -> new ArrayList<>()).add(evaluacion);
        }

        Map<Long, CalidadLoteDTO> resumenes = new LinkedHashMap<>();

        for (Lote lote : loteRepository.findAllConDetalle()) {
            resumenes.put(
                    lote.getIdLote(),
                    resumenDesdeHistorial(
                            lote,
                            porLote.getOrDefault(lote.getIdLote(), List.of())));
        }

        return resumenes;
    }

    // =================================================================
    // APOYO
    // =================================================================

    private void validar(Lote lote, EtapaCalidad etapa, CalidadCafe calificacion) {

        if (etapa == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La etapa es obligatoria");
        }

        if (calificacion == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La calificación es obligatoria");
        }

        if (lote == null || lote.getIdLote() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "El lote es obligatorio");
        }

        if (!Boolean.TRUE.equals(lote.getActivo())
                || "CANCELADO".equalsIgnoreCase(lote.getEstado())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No se puede evaluar un lote cancelado o inactivo");
        }

        Recepcion recepcion = lote.getRecepcion();

        if (recepcion != null
                && "CANCELADA".equalsIgnoreCase(recepcion.getEstado())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No se puede evaluar un lote de una recepción cancelada");
        }

        EtapaCalidad etapaActual = EtapaCalidad.desdeLote(lote.getEstadoCafe());

        if (!etapa.yaFueAlcanzadaPor(etapaActual)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El lote todavía no ha alcanzado la etapa " + etapa);
        }
    }

    private Long resolverUsuarioId(Lote lote, Long idUsuario) {

        if (idUsuario != null) {
            return idUsuario;
        }

        if (lote.getRecepcion() != null
                && lote.getRecepcion().getUsuario() != null) {
            return lote.getRecepcion().getUsuario().getIdUsuario();
        }

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "El usuario responsable es obligatorio");
    }

    private String normalizarObservaciones(String observaciones) {

        if (observaciones == null) {
            return null;
        }

        String limpio = observaciones.trim();
        return limpio.isEmpty() ? null : limpio;
    }

    private CalidadLoteDTO resumenDesdeHistorial(
            Lote lote,
            List<EvaluacionCalidad> historial) {

        Map<EtapaCalidad, EvaluacionCalidad> vigentes = new EnumMap<>(EtapaCalidad.class);

        for (EvaluacionCalidad evaluacion : historial) {
            vigentes.putIfAbsent(evaluacion.getEtapa(), evaluacion);
        }

        List<CalidadEtapaDTO> etapas = new ArrayList<>();

        for (EtapaCalidad etapa : EtapaCalidad.values()) {
            EvaluacionCalidad evaluacion = vigentes.get(etapa);

            if (evaluacion == null) {
                etapas.add(new CalidadEtapaDTO(etapa.name(), null, null, null, null));
            } else {
                etapas.add(new CalidadEtapaDTO(
                        etapa.name(),
                        evaluacion.getCalificacion(),
                        evaluacion.getFechaHora(),
                        nombreUsuario(evaluacion.getUsuario()),
                        evaluacion.getObservaciones()));
            }
        }

        EtapaCalidad etapaActual = EtapaCalidad.desdeLote(lote.getEstadoCafe());

        CalidadCafe cereza = calificacionDe(vigentes, EtapaCalidad.CEREZA);
        CalidadCafe pergamino = calificacionDe(vigentes, EtapaCalidad.PERGAMINO);
        CalidadCafe oro = calificacionDe(vigentes, EtapaCalidad.ORO);

        String estadoCalidad;
        CalidadCafe calidadFinal = null;

        if (etapaActual != EtapaCalidad.ORO) {
            estadoCalidad = PENDIENTE;
        } else if (cereza == null || pergamino == null || oro == null) {
            estadoCalidad = SIN_EVALUAR;
        } else {
            estadoCalidad = COMPLETA;
            calidadFinal = calcularCalidadFinal(cereza, pergamino, oro);
        }

        Long idRecepcion = lote.getRecepcion() == null
                ? null
                : lote.getRecepcion().getIdRecepcion();

        return new CalidadLoteDTO(
                lote.getIdLote(),
                idRecepcion,
                etapaActual.name(),
                estadoCalidad,
                calidadFinal,
                etapas);
    }

    private CalidadCafe calificacionDe(
            Map<EtapaCalidad, EvaluacionCalidad> vigentes,
            EtapaCalidad etapa) {

        EvaluacionCalidad evaluacion = vigentes.get(etapa);
        return evaluacion == null ? null : evaluacion.getCalificacion();
    }

    private EvaluacionCalidadDTO toEvaluacionDTO(EvaluacionCalidad evaluacion) {

        Usuario usuario = evaluacion.getUsuario();

        return new EvaluacionCalidadDTO(
                evaluacion.getIdEvaluacion(),
                evaluacion.getEtapa().name(),
                evaluacion.getCalificacion(),
                evaluacion.getFechaHora(),
                usuario == null ? null : usuario.getIdUsuario(),
                nombreUsuario(usuario),
                evaluacion.getObservaciones());
    }

    private String nombreUsuario(Usuario usuario) {

        if (usuario == null) {
            return null;
        }

        String nombre = ((usuario.getNombre() == null ? "" : usuario.getNombre())
                + " "
                + (usuario.getApellido() == null ? "" : usuario.getApellido())).trim();

        return nombre.isEmpty() ? usuario.getUsername() : nombre;
    }

    /**
     * Utilidad para pruebas y llamadas internas: indica si una calificación
     * es una de las dos permitidas.
     */
    public static boolean esCalificacionValida(CalidadCafe calificacion) {
        return Objects.equals(calificacion, CalidadCafe.BUENA)
                || Objects.equals(calificacion, CalidadCafe.REGULAR);
    }
}
