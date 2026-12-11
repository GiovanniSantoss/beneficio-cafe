package com.beneficio.backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.beneficio.backend.dto.UsuarioDTO;
import com.beneficio.backend.dto.UsuarioRequest;
import com.beneficio.backend.exception.ApiException;
import com.beneficio.backend.model.Usuario;
import com.beneficio.backend.repository.UsuarioRepository;
import com.beneficio.backend.security.Rol;
import com.beneficio.backend.security.TokenSesionService;
import com.beneficio.backend.security.UsuarioAutenticado;

@Service
public class UsuarioService {

    private static final String USERNAME_REGEX = "^[A-Za-z0-9._-]{3,50}$";
    private static final String PASSWORD_MINIMO = "La contraseña debe tener al menos 8 caracteres.";

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenSesionService tokenSesionService;

    public UsuarioService(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            TokenSesionService tokenSesionService) {

        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenSesionService = tokenSesionService;
    }

    @Transactional(readOnly = true)
    public List<UsuarioDTO> listar(boolean incluirEliminados) {

        return usuarioRepository.findAllByOrderByIdUsuarioAsc().stream()
                .filter(usuario -> incluirEliminados
                        || (Boolean.TRUE.equals(usuario.getActivo())
                                && usuario.getFechaBaja() == null))
                .map(UsuarioDTO::desde)
                .toList();
    }

    @Transactional
    public UsuarioDTO crear(UsuarioRequest request) {

        String username = validarUsername(request.username());

        if (usuarioRepository.existsByUsernameIgnoreCase(username)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "USERNAME_OCUPADO",
                    "Ese nombre de usuario ya está en uso.");
        }

        String password = validarPassword(request.password(), true);
        String rol = validarRolGestionable(request.rol(), null);

        Usuario usuario = new Usuario();
        usuario.setUsername(username);
        usuario.setPassword(passwordEncoder.encode(password));
        usuario.setNombre(requerido(request.nombre(), "El nombre es obligatorio."));
        usuario.setApellido(limpiar(request.apellido()));
        usuario.setRol(rol);
        usuario.setActivo(true);
        usuario.setFechaCreacion(LocalDateTime.now());

        return UsuarioDTO.desde(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioDTO actualizar(
            Long id,
            UsuarioRequest request,
            UsuarioAutenticado actual) {

        Usuario usuario = obtener(id);
        asegurarNoEliminado(usuario);

        String username = validarUsername(request.username());

        if (usuarioRepository.existsByUsernameIgnoreCaseAndIdUsuarioNot(username, id)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "USERNAME_OCUPADO",
                    "Ese nombre de usuario ya está en uso.");
        }

        usuario.setUsername(username);
        usuario.setNombre(requerido(request.nombre(), "El nombre es obligatorio."));
        usuario.setApellido(limpiar(request.apellido()));

        boolean cambiaPassword = request.password() != null
                && !request.password().isBlank();

        if (cambiaPassword) {
            usuario.setPassword(passwordEncoder.encode(
                    validarPassword(request.password(), true)));
        }

        Usuario guardado = usuarioRepository.save(usuario);

        if (cambiaPassword) {
            tokenSesionService.cerrarTodasDeUsuario(
                    id,
                    "CONTRASENA_CAMBIADA",
                    actual.idUsuario());
        }

        return UsuarioDTO.desde(guardado);
    }

    @Transactional
    public UsuarioDTO cambiarRol(
            Long id,
            String rol,
            UsuarioAutenticado actual) {

        Usuario usuario = obtener(id);
        asegurarNoEliminado(usuario);

        if (usuario.getIdUsuario().equals(actual.idUsuario())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "ROL_PROPIO",
                    "No puedes cambiar tu propio rol.");
        }

        if (Rol.esDueno(usuario.getRol())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "ROL_DUENO",
                    "El rol del dueño no se puede modificar.");
        }

        usuario.setRol(validarRolGestionable(rol, null));

        return UsuarioDTO.desde(usuarioRepository.save(usuario));
    }

    @Transactional
    public void eliminar(Long id, UsuarioAutenticado actual) {

        Usuario usuario = obtener(id);

        if (usuario.getIdUsuario().equals(actual.idUsuario())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "AUTOELIMINACION",
                    "No puedes eliminar tu propia cuenta.");
        }

        if (Rol.esDueno(usuario.getRol())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "ELIMINAR_DUENO",
                    "La cuenta del dueño no se puede eliminar.");
        }

        if (usuario.getFechaBaja() != null) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "USUARIO_ELIMINADO",
                    "El usuario ya está eliminado.");
        }

        usuario.setActivo(false);
        usuario.setFechaBaja(LocalDateTime.now());
        usuario.setMotivoBaja("Eliminado por " + actual.username());
        usuario.setEliminadoPor(actual.idUsuario());

        usuarioRepository.save(usuario);

        tokenSesionService.cerrarTodasDeUsuario(
                id,
                "USUARIO_ELIMINADO",
                actual.idUsuario());
    }

    @Transactional
    public UsuarioDTO reactivar(Long id) {

        Usuario usuario = obtener(id);

        usuario.setActivo(true);
        usuario.setFechaBaja(null);
        usuario.setMotivoBaja(null);
        usuario.setEliminadoPor(null);

        return UsuarioDTO.desde(usuarioRepository.save(usuario));
    }

    private Usuario obtener(Long id) {

        return usuarioRepository.findById(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "USUARIO_NO_ENCONTRADO",
                        "Usuario no encontrado."));
    }

    private void asegurarNoEliminado(Usuario usuario) {

        if (usuario.getFechaBaja() != null) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "USUARIO_ELIMINADO",
                    "Reactiva el usuario antes de modificarlo.");
        }
    }

    private String validarUsername(String valor) {

        String username = requerido(valor, "El usuario es obligatorio.");

        if (!username.matches(USERNAME_REGEX)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "USERNAME_INVALIDO",
                    "El usuario debe tener entre 3 y 50 caracteres "
                            + "y solo puede usar letras, números, punto, guion y guion bajo.");
        }

        return username;
    }

    private String validarPassword(String valor, boolean obligatoria) {

        if (!obligatoria && (valor == null || valor.isBlank())) {
            return null;
        }

        if (valor == null || valor.length() < 8) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "PASSWORD_INVALIDA",
                    PASSWORD_MINIMO);
        }

        return valor;
    }

    private String validarRolGestionable(String rol, String mensaje) {

        String normalizado = Rol.normalizar(rol);

        if (!Rol.esRolGestionable(normalizado)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "ROL_INVALIDO",
                    mensaje != null
                            ? mensaje
                            : "El rol debe ser administrador o recepcionista.");
        }

        return normalizado;
    }

    private String requerido(String valor, String mensaje) {

        if (valor == null || valor.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CAMPO_REQUERIDO", mensaje);
        }

        return valor.trim();
    }

    private String limpiar(String valor) {

        if (valor == null || valor.isBlank()) {
            return null;
        }

        return valor.trim();
    }
}
