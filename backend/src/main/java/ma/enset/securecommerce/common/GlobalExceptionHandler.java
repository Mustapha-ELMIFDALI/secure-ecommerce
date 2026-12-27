package ma.enset.securecommerce.common;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import ma.enset.securecommerce.security.SecurityErrorHandler;
import org.apache.tomcat.util.http.InvalidParameterException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MultipartException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.io.IOException;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

/**
 * Point unique de sortie des erreurs. Le client reçoit un message neutre ;
 * le détail technique reste dans les journaux du serveur.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private final SecurityErrorHandler securityErrors;

    public GlobalExceptionHandler(SecurityErrorHandler securityErrors) {
        this.securityErrors = securityErrors;
    }

    @ExceptionHandler(NotFoundException.class)
    ProblemDetail notFound(NotFoundException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    }

    @ExceptionHandler(ConflictException.class)
    ProblemDetail conflict(ConflictException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail integrity(DataIntegrityViolationException e) {
        log.warn("Contrainte de base de données violée", e);
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "L'opération entre en conflit avec l'état actuel des données.");
    }

    /** Deux requêtes simultanées sur la même ligne : la seconde est en conflit, le serveur n'est pas en panne. */
    @ExceptionHandler(ConcurrencyFailureException.class)
    ProblemDetail concurrent() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Ces données viennent de changer. Actualisez puis réessayez.");
    }

    @ExceptionHandler(TooManyRequestsException.class)
    ResponseEntity<ProblemDetail> tooMany(TooManyRequestsException e) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, Long.toString(e.retryAfterSeconds()))
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, e.getMessage()));
    }

    @ExceptionHandler(AuthenticationException.class)
    void unauthenticated(AuthenticationException e, HttpServletRequest request, HttpServletResponse response) throws IOException {
        securityErrors.commence(request, response, e);
    }

    /** Refus venant de @PreAuthorize (seconde barrière, après les règles par URL). */
    @ExceptionHandler(AccessDeniedException.class)
    void denied(AccessDeniedException e, HttpServletRequest request, HttpServletResponse response) throws IOException {
        securityErrors.handle(request, response, e);
    }

    /** Requête mal formée détectée par Tomcat (paramètre sans nom, multipart sans délimiteur...) : faute du client, pas du serveur. */
    @ExceptionHandler({InvalidParameterException.class, MultipartException.class})
    ProblemDetail malformed() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "La requête est invalide.");
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail unexpected(Exception e) {
        String incident = UUID.randomUUID().toString();
        log.error("Erreur inattendue, incident {}", incident, e);
        ProblemDetail body = ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Une erreur interne est survenue.");
        body.setProperty("incident", incident);
        return body;
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException e, HttpHeaders headers,
                                                                  HttpStatusCode status, WebRequest request) {
        Map<String, String> errors = new TreeMap<>();
        for (FieldError error : e.getBindingResult().getFieldErrors()) {
            errors.putIfAbsent(error.getField(), error.getDefaultMessage());
        }
        ProblemDetail body = ProblemDetail.forStatusAndDetail(status, "Certaines valeurs ne sont pas valides.");
        body.setProperty("errors", errors);
        return handleExceptionInternal(e, body, headers, status, request);
    }

    /** Les autres erreurs HTTP (JSON illisible, paramètre invalide...) gardent leur code mais perdent leur détail technique. */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception e, Object body, HttpHeaders headers,
                                                             HttpStatusCode status, WebRequest request) {
        if (!(e instanceof MethodArgumentNotValidException)) {
            String detail = switch (status.value()) {
                case 400 -> "La requête est invalide.";
                case 404 -> "Ressource introuvable.";
                case 405 -> "Méthode HTTP non autorisée.";
                case 406 -> "Format de réponse non disponible.";
                case 415 -> "Type de contenu non pris en charge.";
                default -> "La requête n'a pas pu être traitée.";
            };
            body = ProblemDetail.forStatusAndDetail(status, detail);
        }
        return super.handleExceptionInternal(e, body, headers, status, request);
    }
}
