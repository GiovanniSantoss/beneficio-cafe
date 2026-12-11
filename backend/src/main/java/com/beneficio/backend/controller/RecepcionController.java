package com.beneficio.backend.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.beneficio.backend.model.Cafetal;
import com.beneficio.backend.model.Empleado;
import com.beneficio.backend.model.Lote;
import com.beneficio.backend.model.Productor;
import com.beneficio.backend.model.Recepcion;
import com.beneficio.backend.model.Usuario;
import com.beneficio.backend.repository.CafetalRepository;
import com.beneficio.backend.repository.EmpleadoRepository;
import com.beneficio.backend.repository.LoteRepository;
import com.beneficio.backend.repository.ProductorRepository;
import com.beneficio.backend.repository.RecepcionRepository;
import com.beneficio.backend.repository.UsuarioRepository;
import com.beneficio.backend.security.SecurityUtils;
import com.beneficio.backend.service.CalidadService;
import com.beneficio.backend.service.InventarioService;

@RestController
@RequestMapping("/recepciones")
@CrossOrigin(origins = "*")
public class RecepcionController {

    @Autowired
    private RecepcionRepository recepcionRepository;
    @Autowired
    private LoteRepository loteRepository;
    @Autowired
    private CafetalRepository cafetalRepository;
    @Autowired
    private ProductorRepository productorRepository;
    @Autowired
    private UsuarioRepository usuarioRepository;
    @Autowired
    private EmpleadoRepository empleadoRepository;
    @Autowired
    private InventarioService inventarioService;
    @Autowired
    private CalidadService calidadService;

    // ===== LISTAR =====
    @GetMapping
    public List<Recepcion> listar() {
        return recepcionRepository.findAll();
    }

    // ===== BUSCAR POR ID =====
    @GetMapping("/{id}")
    public Optional<Recepcion> buscarPorId(@PathVariable Long id) {
        return recepcionRepository.findById(id);
    }

    // ===== GUARDAR =====
    @PostMapping
    @Transactional
    public Recepcion guardar(@RequestBody Recepcion recepcion) {

        // ===== VALIDACIONES BÁSICAS =====
        if (recepcion.getProductor() == null || recepcion.getProductor().getIdProductor() == null) {
            throw new RuntimeException("El productor es obligatorio");
        }

        if (recepcion.getCafetal() == null || recepcion.getCafetal().getIdCafetal() == null) {
            throw new RuntimeException("El cafetal es obligatorio");
        }

        if (recepcion.getPesoInicial() == null 
            || recepcion.getPesoInicial().compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("El peso inicial debe ser mayor a 0");
        }

        if (recepcion.getCalidadCafe() == null) {
            throw new RuntimeException("La calidad de café es obligatoria");
        }

        if (recepcion.getVarianteCafe() == null) {
            throw new RuntimeException("La variante de café es obligatoria");
        }

        

        // ===== TRAER DATOS REALES DE BD =====
        Productor productorBD = productorRepository.findById(
                recepcion.getProductor().getIdProductor()
        ).orElseThrow(() -> new RuntimeException("Productor no encontrado"));

        Cafetal cafetalBD = cafetalRepository.findById(
                recepcion.getCafetal().getIdCafetal()
        ).orElseThrow(() -> new RuntimeException("Cafetal no encontrado"));

        Long idUsuario = SecurityUtils.actual().idUsuario();

        Usuario usuarioBD = usuarioRepository.findById(idUsuario)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));

        Empleado empleadoBD = null;
        if (recepcion.getEmpleado() != null
                && recepcion.getEmpleado().getIdEmpleado() != null) {

            empleadoBD = empleadoRepository.findById(
                    recepcion.getEmpleado().getIdEmpleado()
            ).orElse(null);
        }

        // ===== VALIDAR RELACIÓN CORRECTA =====
        if (!cafetalBD.getProductor().getIdProductor()
                .equals(productorBD.getIdProductor())) {
            System.out.println("ERROR: cafetal no pertenece al productor");
            return null;
        }

        // ===== CREAR NUEVA RECEPCIÓN LIMPIA =====
        Recepcion nueva = new Recepcion();
        nueva.setProductor(productorBD);
        nueva.setCafetal(cafetalBD);
        nueva.setUsuario(usuarioBD);
        nueva.setEmpleado(empleadoBD);
        nueva.setPesoInicial(recepcion.getPesoInicial());
        nueva.setCalidadCafe(recepcion.getCalidadCafe());
        // La variante se captura en el modal y ya no se modifica después.
        nueva.setVarianteCafe(recepcion.getVarianteCafe());
        nueva.setFechaHora(java.time.LocalDateTime.now());
        nueva.setActivo(true);
        nueva.setEstado("PENDIENTE");

        // ===== GUARDAR =====
        Recepcion guardada = recepcionRepository.save(nueva);

        // ===== CREAR LOTE =====
        Lote lote = new Lote();
        lote.setRecepcion(guardada);
        lote.setEstadoCafe("CEREZA");
        lote.setEstado("PENDIENTE");
        lote.setPesoActual(guardada.getPesoInicial());
        lote.setActivo(true);

        loteRepository.save(lote);

        // ===== REGISTRAR CALIDAD DE CEREZA =====
        calidadService.registrarEnLote(
                lote,
                com.beneficio.backend.model.EtapaCalidad.CEREZA,
                guardada.getCalidadCafe(),
                usuarioBD.getIdUsuario(),
                null);

        // ===== CREAR INVENTARIO INICIAL =====
        inventarioService.crearParaLote(lote, guardada.getPesoInicial());

        return guardada;
    }

    // ===== ELIMINAR =====
    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id) {
        recepcionRepository.deleteById(id);
    }

   @PutMapping("/{id}")
@Transactional
public Recepcion actualizar(@PathVariable Long id, @RequestBody Recepcion datos) {

    Recepcion recepcion = recepcionRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Recepción no encontrada"));

    if ("CANCELADA".equals(recepcion.getEstado())) {
        throw new RuntimeException("No puedes modificar una recepción cancelada");
    }

    if (datos.getCalidadCafe() != null
            && datos.getCalidadCafe() != recepcion.getCalidadCafe()) {

        recepcion.setCalidadCafe(datos.getCalidadCafe());

        loteRepository.findByRecepcionIdRecepcion(id).ifPresent(lote ->
                calidadService.registrarEnLote(
                        lote,
                        com.beneficio.backend.model.EtapaCalidad.CEREZA,
                        datos.getCalidadCafe(),
                        recepcion.getUsuario() == null
                                ? null
                                : recepcion.getUsuario().getIdUsuario(),
                        "Calidad actualizada desde recepción"));
    }

    return recepcionRepository.save(recepcion);
}

    @PutMapping("/{id}/cancelar")
    @Transactional
    public Recepcion cancelar(@PathVariable Long id) {

        Recepcion r = recepcionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Recepción no encontrada"));

        r.setEstado("CANCELADA");
        r.setActivo(false);


        Lote lote = loteRepository.findAll().stream()
                .filter(l -> l.getRecepcion().getIdRecepcion().equals(id))
                .findFirst()
                .orElse(null);

        if (lote != null) {
            lote.setEstado("CANCELADO");
            lote.setActivo(false);
            loteRepository.save(lote);
            inventarioService.anularPorCancelacion(lote);
        }

        return recepcionRepository.save(r);
    }
    

}
