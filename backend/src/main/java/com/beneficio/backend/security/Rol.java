package com.beneficio.backend.security;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Roles válidos del sistema y utilidades para normalizar los valores que
 * llegan desde la base de datos o desde el frontend.
 */
public final class Rol {

    public static final String DUENO = "dueno";
    public static final String ADMINISTRADOR = "administrador";
    public static final String RECEPCIONISTA = "recepcionista";

    private Rol() {
    }

    public static String normalizar(String valor) {

        if (valor == null) {
            return "";
        }

        String limpio = Normalizer.normalize(valor, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .trim()
                .toLowerCase(Locale.ROOT);

        return switch (limpio) {
            case "dueno", "propietario", "owner" -> DUENO;
            case "admin", "administrador" -> ADMINISTRADOR;
            case "recepcion", "recepcionista" -> RECEPCIONISTA;
            default -> limpio;
        };
    }

    public static String autoridad(String rol) {
        return "ROLE_" + normalizar(rol).toUpperCase(Locale.ROOT);
    }

    public static boolean esRolGestionable(String rol) {
        String normalizado = normalizar(rol);
        return ADMINISTRADOR.equals(normalizado)
                || RECEPCIONISTA.equals(normalizado);
    }

    public static boolean esDueno(String rol) {
        return DUENO.equals(normalizar(rol));
    }
}
