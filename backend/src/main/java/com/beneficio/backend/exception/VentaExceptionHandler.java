package com.beneficio.backend.exception;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import com.beneficio.backend.controller.CompradorController;
import com.beneficio.backend.controller.PrecioController;
import com.beneficio.backend.controller.PresentacionController;
import com.beneficio.backend.controller.VentaController;

/**
 * Devuelve el motivo de los ResponseStatusException lanzados por los
 * controladores del módulo Ventas. Se limita a esos controladores para no
 * cambiar el formato de error de los demás módulos.
 */
@RestControllerAdvice(assignableTypes = {
        VentaController.class,
        PrecioController.class,
        PresentacionController.class,
        CompradorController.class
})
public class VentaExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> manejar(ResponseStatusException ex) {

        String mensaje = ex.getReason() == null
                ? "No se pudo completar la operación."
                : ex.getReason();

        return ResponseEntity.status(ex.getStatusCode())
                .body(Map.of("message", mensaje));
    }
}
