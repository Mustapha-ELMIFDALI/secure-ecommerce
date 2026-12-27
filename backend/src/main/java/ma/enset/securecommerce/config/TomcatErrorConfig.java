package ma.enset.securecommerce.config;

import ma.enset.securecommerce.security.SecurityHeaders;
import org.apache.catalina.connector.Request;
import org.apache.catalina.connector.Response;
import org.apache.catalina.valves.ErrorReportValve;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.tomcat.ConfigurableTomcatWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;

/** Tomcat refuse certaines adresses avant Spring (« %2f », accolades...). Sa page HTML devient une réponse JSON avec les en-têtes de sécurité. */
@Configuration
public class TomcatErrorConfig {
    @Bean
    WebServerFactoryCustomizer<ConfigurableTomcatWebServerFactory> tomcatErrors(JsonMapper json) {
        return factory -> factory.addContextCustomizers(
                context -> context.getParent().getPipeline().addValve(new JsonErrorValve(json)));
    }

    static final class JsonErrorValve extends ErrorReportValve {
        private static final Logger log = LoggerFactory.getLogger(JsonErrorValve.class);
        private final JsonMapper json;

        JsonErrorValve(JsonMapper json) {
            this.json = json;
        }

        /** Mêmes conditions que Tomcat : une erreur, aucun contenu déjà écrit, un seul rapport par réponse. */
        @Override
        protected void report(Request request, Response response, Throwable failure) {
            HttpStatus status = HttpStatus.resolve(response.getStatus());
            if (status == null || !status.isError() || response.getContentWritten() > 0 || !response.setErrorReported()) {
                return;
            }
            String detail = status.is4xxClientError() ? "La requête est invalide." : "Une erreur interne est survenue.";
            try {
                SecurityHeaders.writeTo(response);
                response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
                response.setCharacterEncoding("UTF-8");
                response.getOutputStream().write(json.writeValueAsBytes(ProblemDetail.forStatusAndDetail(status, detail)));
                response.finishResponse();
            } catch (IOException e) {
                log.debug("Client déconnecté avant la fin de la réponse", e);
            }
        }
    }
}
