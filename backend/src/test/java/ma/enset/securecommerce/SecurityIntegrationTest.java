package ma.enset.securecommerce;

import com.jayway.jsonpath.JsonPath;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.PlainJWT;
import com.nimbusds.jwt.SignedJWT;
import ma.enset.securecommerce.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.net.URI;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Chaque test vérifie une protection contre une vraie base PostgreSQL jetable. */
@Testcontainers
@AutoConfigureMockMvc
@SpringBootTest(properties = {
        "app.jwt.secret=" + SecurityIntegrationTest.TEST_KEY,
        "app.demo.enabled=true",
        "app.demo.admin-password=" + SecurityIntegrationTest.TEST_PASSWORD,
        "app.demo.alice-password=" + SecurityIntegrationTest.TEST_PASSWORD,
        "app.demo.bob-password=" + SecurityIntegrationTest.TEST_PASSWORD,
        "app.rate-limit.login-per-ip=100000",
        "app.rate-limit.register-per-ip=100000"})
class SecurityIntegrationTest {
    static final String TEST_KEY = "cle-de-test-uniquement-pour-junit-0123456789";
    static final String TEST_PASSWORD = "phrase-fictive-junit";
    private static final String DELIVERY = """
            {"recipientName":"Test Fictif","address":"1 rue du Test","city":"Mohammedia"}""";

    @Container
    @ServiceConnection
    static final PostgreSQLContainer DB = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired
    MockMvc mvc;
    @Autowired
    UserRepository users;
    @Autowired
    JdbcTemplate jdbc;
    @Autowired
    PlatformTransactionManager transactions;

    // --- Contrôle d'accès

    @Test
    void uneCommandeNEstLisibleQueParSonProprietaireOuUnAdmin() throws Exception {
        String alice = login("alice@example.com");
        long orderId = order(alice, 4, 1);

        call(get("/api/orders/" + orderId), alice).andExpect(status().isOk());
        call(get("/api/orders/" + orderId), login("admin@example.com")).andExpect(status().isOk());
        call(get("/api/orders/" + orderId), login("bob@example.com")).andExpect(status().isNotFound());
        mvc.perform(get("/api/orders/" + orderId)).andExpect(status().isUnauthorized());
    }

    @Test
    void unArticleDePanierNEstModifiableQueParSonProprietaire() throws Exception {
        String carol = newUser();
        String mallory = newUser();
        long itemId = addToCart(carol, 1, 2);

        call(put("/api/cart/items/" + itemId), mallory, "{\"quantity\":9}").andExpect(status().isNotFound());
        call(delete("/api/cart/items/" + itemId), mallory).andExpect(status().isNotFound());
        call(get("/api/cart"), carol).andExpect(jsonPath("$.items[0].quantity").value(2));
    }

    @Test
    void lesRoutesAdminSontRefuseesAuxUtilisateurs() throws Exception {
        String user = newUser();
        String product = """
                {"name":"Essai","description":"Essai","category":"PROTECTION","price":1.00,"stock":1}""";
        call(get("/api/admin/users"), user).andExpect(status().isForbidden());
        call(get("/api/admin/orders"), user).andExpect(status().isForbidden());
        call(post("/api/products"), user, product).andExpect(status().isForbidden());
        call(put("/api/products/1"), user, product).andExpect(status().isForbidden());
        call(delete("/api/products/1"), user).andExpect(status().isForbidden());

        call(get("/api/admin/users"), login("admin@example.com")).andExpect(status().isOk())
                .andExpect(content().string(not(containsString("password"))))
                .andExpect(content().string(not(containsString("$2"))));
    }

    @Test
    void leRoleNePeutPasEtreChoisiParLeClient() throws Exception {
        String body = """
                {"name":"Test Role","email":"role@example.com","password":"phrase-fictive-role","role":"ADMIN"}""";
        send(post("/api/auth/register"), body).andExpect(status().isBadRequest());
        assertThat(users.findByEmail("role@example.com")).isEmpty();
        call(put("/api/users/me"), newUser(), "{\"name\":\"Test\",\"role\":\"ADMIN\"}").andExpect(status().isBadRequest());
    }

    // --- JWT

    @Test
    void lesJetonsInvalidesSontRefuses() throws Exception {
        String subject = users.findByEmail("admin@example.com").orElseThrow().getId().toString();
        Instant later = Instant.now().plusSeconds(600);

        assertThat(statusWith(sign(claims(subject, later).build(), TEST_KEY))).as("témoin valide").isEqualTo(200);
        assertThat(statusWith("abc.def.ghi")).as("mal formé").isEqualTo(401);
        assertThat(statusWith(sign(claims(subject, later).build(), "une-autre-cle-de-test-0123456789-abcdef"))).as("autre clé").isEqualTo(401);
        assertThat(statusWith(sign(claims(subject, Instant.now().minusSeconds(5)).build(), TEST_KEY))).as("expiré").isEqualTo(401);
        assertThat(statusWith(sign(claims(subject, null).build(), TEST_KEY))).as("sans expiration").isEqualTo(401);
        assertThat(statusWith(sign(claims(subject, later).issuer("autre").build(), TEST_KEY))).as("autre émetteur").isEqualTo(401);
        assertThat(statusWith(sign(claims(subject, later).audience("autre").build(), TEST_KEY))).as("autre audience").isEqualTo(401);
        assertThat(statusWith(sign(claims(subject, later).claim("ver", 99).build(), TEST_KEY))).as("version révoquée").isEqualTo(401);
        assertThat(statusWith(new PlainJWT(claims(subject, later).build()).serialize())).as("alg none").isEqualTo(401);
    }

    @Test
    void laDeconnexionEtLeChangementDeMotDePasseRevoquentLesJetons() throws Exception {
        String email = register();
        String first = login(email);
        call(post("/api/auth/logout"), first).andExpect(status().isNoContent());
        call(get("/api/users/me"), first).andExpect(status().isUnauthorized());

        String second = login(email);
        call(put("/api/users/me/password"), second,
                "{\"currentPassword\":\"" + TEST_PASSWORD + "\",\"newPassword\":\"autre-phrase-fictive\"}").andExpect(status().isNoContent());
        call(get("/api/users/me"), second).andExpect(status().isUnauthorized());
    }

    // --- Mots de passe et tentatives répétées

    @Test
    void lesMotsDePasseSontHachesEtLesPlusCourantsRefuses() throws Exception {
        assertThat(users.findByEmail(register()).orElseThrow().getPasswordHash()).startsWith("$2").doesNotContain(TEST_PASSWORD);
        for (String weak : List.of("court", "1234567890", "PASSWORD123", "é".repeat(40))) {
            send(post("/api/auth/register"), registration("faible@example.com", weak)).andExpect(status().isBadRequest());
        }
    }

    @Test
    void leMotDePasseEstVerifieTelQuel() throws Exception {
        String email = register();
        for (String variant : List.of(TEST_PASSWORD.toUpperCase(), TEST_PASSWORD + " ", TEST_PASSWORD.substring(0, 12))) {
            send(post("/api/auth/login"), credentials(email, variant)).andExpect(status().isUnauthorized());
        }
        send(post("/api/auth/login"), credentials(email, TEST_PASSWORD)).andExpect(status().isOk());
    }

    @Test
    void lesTentativesRepeteesSontBloqueesMemeEnParallele() throws Exception {
        String email = register();
        AtomicInteger verified = new AtomicInteger();
        Callable<Void> attempt = () -> {
            int code = send(post("/api/auth/login"), credentials(email, "mauvais-mot-de-passe")).andReturn().getResponse().getStatus();
            if (code == 401) {
                verified.incrementAndGet();
            }
            return null;
        };
        try (var pool = Executors.newFixedThreadPool(8)) {
            pool.invokeAll(java.util.Collections.nCopies(16, attempt));
        }
        assertThat(verified.get()).isEqualTo(5);
        send(post("/api/auth/login").header("X-Forwarded-For", "203.0.113.9"), credentials(email, TEST_PASSWORD))
                .andExpect(status().isTooManyRequests()).andExpect(header().exists("Retry-After"));
    }

    // --- Entrées et règles métier

    @Test
    void laRechercheTraiteLesInjectionsCommeDuTexteOuLesRefuse() throws Exception {
        for (String payload : List.of("' OR '1'='1", "x' UNION SELECT password_hash FROM users--", "%", "<script>", "\u0000")) {
            mvc.perform(get("/api/products").param("search", payload)).andExpect(status().isBadRequest())
                    .andExpect(content().string(not(containsString("SQL"))));
        }
        mvc.perform(get("/api/products").param("search", "l'intérieur")).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void lePrixEnvoyeParLeClientEstRefuseEtLeTotalVientDeLaBase() throws Exception {
        String user = newUser();
        call(post("/api/cart/items"), user, "{\"productId\":1,\"quantity\":1,\"unitPrice\":0.01}").andExpect(status().isBadRequest());
        addToCart(user, 1, 2);
        call(post("/api/orders"), user, DELIVERY.replace("}", ",\"total\":1}")).andExpect(status().isBadRequest());
        call(post("/api/orders"), user, DELIVERY).andExpect(status().isCreated()).andExpect(jsonPath("$.total").value(698.00));
    }

    @Test
    void lesQuantitesInvalidesSontRefusees() throws Exception {
        String user = newUser();
        for (String quantity : List.of("0", "-1", "21", "1.5", "\"1\"", "null", "99999999999")) {
            call(post("/api/cart/items"), user, "{\"productId\":1,\"quantity\":" + quantity + "}").andExpect(status().isBadRequest());
        }
        call(post("/api/cart/items"), user, "{\"productId\":12,\"quantity\":1}").andExpect(status().isConflict());
    }

    @Test
    void lesMeilleuresVentesSuiventLesCommandesEtRestentRecherchables() throws Exception {
        for (int i = 0; i < 3; i++) {
            order(newUser(), 7, 20);
        }
        mvc.perform(get("/api/products?sort=MEILLEURES_VENTES&size=1")).andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(7))
                .andExpect(jsonPath("$.totalElements").value(org.hamcrest.Matchers.greaterThanOrEqualTo(12)));
        mvc.perform(get("/api/products?sort=MEILLEURES_VENTES&category=PROTECTION&search=coffre")).andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1));
    }

    @Test
    void lesCaracteresDeControleUnicodeSontRefuses() throws Exception {
        String user = newUser();
        for (String hidden : new String[] {"\\u0007", "\\u0085", "\\u009b"}) {
            call(put("/api/users/me"), user, "{\"name\":\"Nom" + hidden + "\"}").andExpect(status().isBadRequest());
        }
    }

    @Test
    void lesCaracteresInvisiblesSontRefuses() throws Exception {
        String user = newUser();
        for (String hidden : new String[] {"\\u00ad", "\\u200b", "\\u200d", "\\u2028", "\\u202e", "\\u2066", "\\ufeff"}) {
            call(put("/api/users/me"), user, "{\"name\":\"Nom" + hidden + "fictif\"}").andExpect(status().isBadRequest());
        }
        for (String name : new String[] {"Zoé Lefèvre-Ñandú", "مصطفى", "O’Connor 😀"}) {
            call(put("/api/users/me"), user, "{\"name\":\"" + name + "\"}").andExpect(status().isOk());
        }
    }

    @Test
    void deuxCommandesSimultaneesNeVendentPasPlusQueLeStock() throws Exception {
        String first = newUser();
        String second = newUser();
        addToCart(first, 11, 4);    // stock initial : 6
        addToCart(second, 11, 4);
        List<Callable<Integer>> buyers = List.of(
                () -> call(post("/api/orders"), first, DELIVERY).andReturn().getResponse().getStatus(),
                () -> call(post("/api/orders"), second, DELIVERY).andReturn().getResponse().getStatus());
        try (var pool = Executors.newFixedThreadPool(2)) {
            List<Integer> codes = pool.invokeAll(buyers).stream().map(f -> f.resultNow()).sorted().toList();
            assertThat(codes).containsExactly(201, 409);
        }
        mvc.perform(get("/api/products/11")).andExpect(jsonPath("$.stock").value(2));
    }

    /** Le retrait reste en attente de validation jusqu'à ce que la modification soit bloquée derrière lui : la collision est certaine. */
    @Test
    void unArticleRetirePendantSaModificationDonneUnConflit() throws Exception {
        String user = newUser();
        long itemId = addToCart(user, 1, 1);
        try (var pool = Executors.newSingleThreadExecutor()) {
            var change = new TransactionTemplate(transactions).execute(tx -> {
                jdbc.update("DELETE FROM cart_items WHERE id = ?", itemId);
                var request = pool.submit(() -> call(put("/api/cart/items/" + itemId), user, "{\"quantity\":3}").andReturn().getResponse());
                long limit = System.nanoTime() + 10_000_000_000L;
                while (jdbc.queryForObject("SELECT count(*) FROM pg_locks WHERE NOT granted", Integer.class) == 0) {
                    assertThat(System.nanoTime()).as("la modification doit attendre le retrait").isLessThan(limit);
                    Thread.onSpinWait();
                }
                return request;
            });
            assertThat(change.get().getStatus()).isEqualTo(409);
            assertThat(change.get().getContentAsString()).doesNotContain("Exception", "cart_items");
        }
    }

    // --- Configuration

    @Test
    void corsEnTetesEtActuatorSontRestreints() throws Exception {
        mvc.perform(options("/api/products").header("Origin", "http://malveillant.example").header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden()).andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
        mvc.perform(get("/api/products").header("Origin", "http://localhost:5173"))
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(header().doesNotExist("Access-Control-Allow-Credentials"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Cross-Origin-Resource-Policy", "same-origin"))
                .andExpect(header().string("Content-Security-Policy", containsString("default-src 'none'")));
        mvc.perform(get("/actuator/health")).andExpect(status().isOk()).andExpect(jsonPath("$.components").doesNotExist());
        mvc.perform(get("/actuator/env")).andExpect(status().isUnauthorized());
        mvc.perform(get("/v3/api-docs")).andExpect(status().isNotFound());
    }

    @Test
    void lesErreursNeRevelentAucunDetailTechnique() throws Exception {
        send(post("/api/auth/login"), "{pas du json").andExpect(status().isBadRequest())
                .andExpect(content().string(not(containsString("jackson")))).andExpect(content().string(not(containsString("Exception"))));
        mvc.perform(get("/api/products/abc")).andExpect(status().isBadRequest())
                .andExpect(content().string(not(containsString("java."))));
    }

    @Test
    void lesRequetesRefuseesParLePareFeuGardentLeFormatDErreurCommun() throws Exception {
        mvc.perform(request(HttpMethod.valueOf("QUERY"), "/api/products")).andExpect(status().isMethodNotAllowed())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        mvc.perform(get(URI.create("/api/orders/a%3Bb"))).andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Cross-Origin-Resource-Policy", "same-origin"))
                .andExpect(header().string("Content-Security-Policy", containsString("default-src 'none'")));
    }

    // --- Outils

    private ResultActions call(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mvc.perform(request.header("Authorization", "Bearer " + token));
    }

    private ResultActions call(MockHttpServletRequestBuilder request, String token, String json) throws Exception {
        return call(request.contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private int statusWith(String token) throws Exception {
        return call(get("/api/admin/users"), token).andReturn().getResponse().getStatus();
    }

    private String register() throws Exception {
        String email = "test-" + UUID.randomUUID() + "@example.com";
        send(post("/api/auth/register"), registration(email, TEST_PASSWORD)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("USER"));
        return email;
    }

    private String newUser() throws Exception {
        return login(register());
    }

    private String login(String email) throws Exception {
        String body = send(post("/api/auth/login"), credentials(email, TEST_PASSWORD)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    private long addToCart(String token, long productId, int quantity) throws Exception {
        String body = call(post("/api/cart/items"), token, "{\"productId\":" + productId + ",\"quantity\":" + quantity + "}")
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    private long order(String token, long productId, int quantity) throws Exception {
        addToCart(token, productId, quantity);
        String body = call(post("/api/orders"), token, DELIVERY).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    private static String credentials(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    private static String registration(String email, String password) {
        return "{\"name\":\"Compte Fictif\",\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    private static JWTClaimsSet.Builder claims(String subject, Instant expiry) {
        return new JWTClaimsSet.Builder().subject(subject).issuer("secure-ecommerce").audience("secure-ecommerce-api")
                .claim("ver", 0).expirationTime(expiry == null ? null : Date.from(expiry));
    }

    private static String sign(JWTClaimsSet claims, String key) throws Exception {
        SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
        jwt.sign(new MACSigner(key));
        return jwt.serialize();
    }
}
