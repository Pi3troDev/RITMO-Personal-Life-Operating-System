package br.com.pietroalves.dev.ritmo.dream;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.common.LogoImage;
import br.com.pietroalves.dev.ritmo.support.PostgresContainerSupport;
import com.jayway.jsonpath.JsonPath;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

/**
 * Os limites de envio num servidor de verdade. O MockMvc não aplica o limite de multipart do
 * application.yaml, que vale para a API toda.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class UploadLimitsIT extends PostgresContainerSupport {

    private static final int MEGABYTE = 1024 * 1024;

    private final HttpClient http = HttpClient.newHttpClient();

    @LocalServerPort
    private int port;

    private String token;

    private HttpRequest.Builder request(String path) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        return token == null ? builder : builder.header("Authorization", "Bearer " + token);
    }

    private HttpResponse<String> postJson(String path, String json) throws IOException, InterruptedException {
        return http.send(
                request(path)
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(json))
                        .build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> putFile(String path, byte[] file) throws IOException, InterruptedException {
        String boundary = "limite-" + UUID.randomUUID();
        ByteArrayOutputStream body = new ByteArrayOutputStream();
        body.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.png\"\r\n"
                        + "Content-Type: image/png\r\n\r\n")
                .getBytes(StandardCharsets.UTF_8));
        body.write(file);
        body.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
        return http.send(
                request(path)
                        .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                        .PUT(HttpRequest.BodyPublishers.ofByteArray(body.toByteArray()))
                        .build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private String create(String path, String json) throws IOException, InterruptedException {
        HttpResponse<String> response = postJson(path, json);
        assertThat(response.statusCode()).isEqualTo(201);
        return JsonPath.read(response.body(), "$.id");
    }

    private void logIn() throws IOException, InterruptedException {
        HttpResponse<String> response = postJson(
                "/api/v1/auth/register",
                "{\"email\":\"limite-" + UUID.randomUUID() + "@example.com\",\"password\":\"uma-senha-forte-123\","
                        + "\"name\":\"Pessoa de Teste\"}");
        token = JsonPath.read(response.body(), "$.accessToken");
    }

    @Test
    void dreamPhotosGoUpTo8MegabytesAndLogosStayAt1() throws Exception {
        logIn();
        String dream = "/api/v1/dreams/" + create("/api/v1/dreams", "{\"title\":\"Foto grande\"}") + "/image";
        String shortcut = "/api/v1/shortcuts/"
                + create("/api/v1/shortcuts", "{\"title\":\"a\",\"url\":\"https://example.com\"}") + "/logo";
        String project = "/api/v1/projects/" + create("/api/v1/projects", "{\"name\":\"Projeto\"}") + "/logo";

        byte[] photo = TestImages.noisePng(1500, 1500);
        assertThat(photo.length).isBetween(6 * MEGABYTE, 8 * MEGABYTE);
        assertThat(putFile(dream, photo).statusCode()).isEqualTo(200);
        assertThat(putFile(dream, Arrays.copyOf(photo, 9 * MEGABYTE)).statusCode()).isEqualTo(413);

        byte[] largestLogo = Arrays.copyOf(TestImages.png(TestImages.quadrants(8, 8)), LogoImage.MAX_BYTES);
        byte[] tooLarge = Arrays.copyOf(largestLogo, LogoImage.MAX_BYTES + 1);
        for (String logo : new String[] {shortcut, project}) {
            assertThat(putFile(logo, largestLogo).statusCode()).isEqualTo(200);
            HttpResponse<String> refused = putFile(logo, tooLarge);
            assertThat(refused.statusCode()).isEqualTo(400);
            assertThat(refused.body()).contains("1 MB");
            assertThat(putFile(logo, Arrays.copyOf(largestLogo, 5 * MEGABYTE)).statusCode()).isEqualTo(400);
        }
    }
}
