package br.com.pietroalves.dev.ritmo.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.config.SecurityProperties;
import jakarta.validation.Validation;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;

class SecurityPropertiesTest {

    @Test
    void corsRejectsWildcardOrigins() {
        assertThatThrownBy(() -> new SecurityProperties.Cors(List.of("*")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new SecurityProperties.Cors(List.of("https://*.example.com")))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void shortJwtSecretIsRejectedByValidation() {
        var jwt = new SecurityProperties.Jwt("curto", "issuer", Duration.ofMinutes(15));
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            assertThat(factory.getValidator().validate(jwt)).isNotEmpty();
        }
    }

    @Test
    void jwtToStringNeverLeaksTheSecret() {
        var jwt = new SecurityProperties.Jwt("super-secret-value-0123456789abcdef", "issuer", Duration.ofMinutes(15));

        assertThat(jwt.toString()).doesNotContain("super-secret-value");
    }
}
