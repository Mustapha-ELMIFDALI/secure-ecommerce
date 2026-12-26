package ma.enset.securecommerce.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.media.MapSchema;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
@OpenAPIDefinition(
        info = @Info(title = "Secure E-Commerce API", version = "1.0.0",
                description = "API de démonstration du projet de module n° 1 (Sécurité des applications, ENSET Mohammedia)."),
        security = @SecurityRequirement(name = "bearer"))
@SecurityScheme(name = "bearer", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class OpenApiConfig {

    /** Toutes les réponses d'erreur partagent le même format application/problem+json. */
    @Bean
    OpenApiCustomizer problemResponses() {
        return api -> {
            Schema<?> problem = new ObjectSchema()
                    .addProperty("type", new StringSchema())
                    .addProperty("title", new StringSchema())
                    .addProperty("status", new IntegerSchema())
                    .addProperty("detail", new StringSchema())
                    .addProperty("instance", new StringSchema())
                    .addProperty("errors", new MapSchema().additionalProperties(new StringSchema()))
                    .required(List.of("title", "status", "detail"));
            api.getComponents().addSchemas("Problem", problem);
            Content content = new Content().addMediaType("application/problem+json",
                    new MediaType().schema(new Schema<>().$ref("#/components/schemas/Problem")));
            api.getPaths().values().stream()
                    .flatMap(path -> path.readOperations().stream())
                    // Un jeton invalide est refusé partout, même sur une route publique.
                    .peek(operation -> operation.getResponses().computeIfAbsent("401",
                            code -> new ApiResponse().description("Jeton fourni mais invalide")))
                    .flatMap(operation -> operation.getResponses().entrySet().stream())
                    .forEach(response -> {
                        if (response.getKey().startsWith("4")) {
                            response.getValue().setContent(content);
                        } else if (response.getKey().equals("204")) {
                            response.getValue().setContent(null);
                        }
                    });
        };
    }
}
