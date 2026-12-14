package br.com.pietroalves.dev.ritmo.auth.service;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PasswordPolicyTest {

    private final PasswordPolicy policy = new PasswordPolicy();

    @Test
    void acceptsAStrongPassword() {
        assertThatCode(() -> policy.validate("uma-senha-forte-123", "ana@example.com")).doesNotThrowAnyException();
    }

    @ParameterizedTest(name = "{1}")
    @CsvSource({
        "curta1,muito curta",
        "somenteletrasaqui,sem número",
        "1234567890123,sem letra",
    })
    void rejectsWeakPasswords(String password, String reason) {
        assertThatThrownBy(() -> policy.validate(password, "ana@example.com"))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void rejectsPasswordLongerThan72Bytes() {
        String tooLong = "a1".repeat(37); // 74 bytes
        assertThatThrownBy(() -> policy.validate(tooLong, "ana@example.com"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("longa");
    }

    @Test
    void countsBytesNotCharacters() {
        String multiByte = "ç1".repeat(20); // 40 caracteres, 60 bytes: ainda cabe
        assertThatCode(() -> policy.validate(multiByte, "ana@example.com")).doesNotThrowAnyException();
        String multiByteTooLong = "ç1".repeat(30); // 60 caracteres, 90 bytes: não cabe
        assertThatThrownBy(() -> policy.validate(multiByteTooLong, "ana@example.com"))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void rejectsPasswordContainingTheEmail() {
        assertThatThrownBy(() -> policy.validate("xx-ana@example.com-1", "ana@example.com"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("e-mail");
    }
}
