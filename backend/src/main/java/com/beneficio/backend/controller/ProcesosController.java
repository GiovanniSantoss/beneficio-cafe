package com.beneficio.backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.beneficio.backend.dto.ProcesoRequestDTO;
import com.beneficio.backend.model.Empleado;
import com.beneficio.backend.model.EtapaCalidad;
import com.beneficio.backend.model.Lote;
import com.beneficio.backend.model.Procesos;
import com.beneficio.backend.model.Recepcion;
import com.beneficio.backend.repository.EmpleadoRepository;
import com.beneficio.backend.repository.LoteRepository;
import com.beneficio.backend.repository.ProcesosRepository;
import com.beneficio.backend.repository.RecepcionRepository;
import com.beneficio.backend.security.SecurityUtils;
import com.beneficio.backend.service.CalidadService;
import com.beneficio.backend.service.InventarioService;

@RestController
@RequestMapping("/procesos")
@CrossOrigin("*")
public class ProcesosController {

    @Autowired
    private ProcesosRepository procesosRepository;

    @Autowired
    private LoteRepository loteRepository;

    @Autowired
    private RecepcionRepository recepcionRepository;

    @Autowired
    private EmpleadoRepository empleadoRepository;

    @Autowired
    private InventarioService inventarioService;

    @Autowired
    private CalidadService calidadService;

    @GetMapping
    public List<Procesos> getAll() {
        return procesosRepository.findAll();
    }

    @GetMapping("/lote/{idLote}")
    public List<Procesos> getByLote(@PathVariable Long idLote) {
        return procesosRepository.findByLote_IdLote(idLote);
    }

    @PostMapping
    @Transactional
    public Procesos create(@RequestBody ProcesoRequestDTO request) {

        // VALIDAR LOTE
        if (request.lote() == null || request.lote().getIdLote() == null) {
            throw new RuntimeException("El lote es obligatorio");
        }

        // Obtener y bloquear el lote para que etapa, peso y calidad sean consistentes
        Lote lote = loteRepository.findByIdForUpdate(request.lote().getIdLote())
                .orElseThrow(() -> new RuntimeException("Lote no encontrado"));

        // VALIDAR PESO NULL
        if (request.pesoResultante() == null) {
            throw new RuntimeException("El peso resultante es obligatorio");
        }

        // VALIDAR PESO > 0
        if (request.pesoResultante().compareTo(java.math.BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("El peso debe ser mayor a 0");
        }

        // VALIDAR QUE NO AUMENTE
        if (request.pesoResultante().compareTo(lote.getPesoActual()) > 0) {
            throw new RuntimeException("El peso no puede ser mayor al actual del lote");
        }

        // VALIDAR LOTE ACTIVO
        if (!Boolean.TRUE.equals(lote.getActivo())) {
            throw new RuntimeException("El lote está inactivo");
        }

        // VALIDAR CALIDAD DE LA ETAPA RESULTANTE
        if (request.calidad() == null) {
            throw new RuntimeException("La calidad de la etapa resultante es obligatoria");
        }

        EtapaCalidad etapaActual = EtapaCalidad.desdeLote(lote.getEstadoCafe());
        EtapaCalidad etapaResultante = EtapaCalidad.siguiente(etapaActual);

        if (etapaResultante == null) {
            throw new RuntimeException("El lote ya se encuentra en la etapa ORO");
        }

        // Empleado validado contra la base de datos
        Empleado empleado = null;

        if (request.empleado() != null && request.empleado().getIdEmpleado() != null) {
            empleado = empleadoRepository.findById(request.empleado().getIdEmpleado())
                    .orElse(null);
        }

        // Guardar proceso
        Procesos nuevo = new Procesos();
        nuevo.setLote(lote);
        nuevo.setTipoProceso(request.tipoProceso());
        nuevo.setPesoResultante(request.pesoResultante());
        nuevo.setEmpleado(empleado);

        Procesos guardado = procesosRepository.save(nuevo);

        // Actualizar peso
        lote.setPesoActual(request.pesoResultante());

        // Avanzar etapa
        lote.setEstadoCafe(etapaResultante.name());

        if (etapaResultante == EtapaCalidad.ORO) {
            lote.setEstado("PROCESADO");

            Recepcion recepcion = lote.getRecepcion();

            if (recepcion != null) {
                recepcion.setEstado("COMPLETA");
                recepcionRepository.save(recepcion);
            }
        }

        loteRepository.save(lote);

        // Sincronizar existencias
        inventarioService.actualizarStock(lote, request.pesoResultante());

        // Registrar la calidad de la etapa que acaba de alcanzar el lote
        calidadService.registrarEnLote(
                lote,
                etapaResultante,
                request.calidad(),
                SecurityUtils.actual().idUsuario(),
                null);

        return guardado;
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        procesosRepository.deleteById(id);
    }
}
