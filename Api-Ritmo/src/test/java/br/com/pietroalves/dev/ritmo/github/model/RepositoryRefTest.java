package br.com.pietroalves.dev.ritmo.github.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class RepositoryRefTest {

    @ParameterizedTest
    @ValueSource(strings = {
        "https://github.com/ana/ritmo",
        "https://github.com/ana/ritmo/",
        "https://github.com/ana/ritmo.git",
        "https://www.github.com/ana/ritmo",
        "https://github.com/ana/ritmo/tree/main/src",
        "  https://github.com/ana/ritmo?tab=readme  "
    })
    void understandsCommonWaysToPasteARepositoryLink(String url) {
        assertThat(RepositoryRef.parse(url)).map(RepositoryRef::fullName).contains("ana/ritmo");
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {
        "http://github.com/ana/ritmo",
        "https://gitlab.com/ana/ritmo",
        "https://github.com.evil.example/ana/ritmo",
        "https://evil.example/https://github.com/ana/ritmo",
        "https://user@github.com/ana/ritmo",
        "https://github.com/ana",
        "https://github.com/ana/..",
        "https://github.com/../ritmo",
        "https://github.com/ana%2F..%2F/ritmo"
    })
    void refusesAnythingThatIsNotARepositoryOnGitHub(String url) {
        assertThat(RepositoryRef.parse(url)).isEmpty();
    }
}
