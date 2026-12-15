package br.com.pietroalves.dev.ritmo.devspace;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Diário de bugs e ideias de projetos contra o banco de verdade. */
class BugAndIdeaApiIT extends DevSpaceApiTest {

    private static String bug(String title, String extra) {
        return "{\"title\":\"" + title + "\",\"problem\":\"Deu 500\"" + extra + "}";
    }

    private static String idea(String extra) {
        return "{\"title\":\"App de receitas\"" + extra + "}";
    }

    @Test
    void optionalTextsDefaultToEmptyAndTheNewestComesFirst() throws Exception {
        TestSession me = registerUser();
        idOf(me, BUGS, bug("Primeiro", ""));
        String second = idOf(me, BUGS, bug("Segundo", ""));

        read(me, BUGS)
                .andExpect(jsonPath("$[0].title").value("Segundo"))
                .andExpect(jsonPath("$[1].title").value("Primeiro"))
                .andExpect(jsonPath("$[0].cause").value(""))
                .andExpect(jsonPath("$[0].code").value(""))
                .andExpect(jsonPath("$[0].tags").isEmpty());

        String full = ",\"cause\":\"nulo\",\"solution\":\"checar\",\"code\":\"  if (a) {\\n  }\",\"language\":\"java\","
                + "\"tags\":[\"spring\",\"jpa\"],\"solvedOn\":\"2026-12-14\"";
        replace(me, BUGS + "/" + second, bug("Segundo", full))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("  if (a) {\n  }"))
                .andExpect(jsonPath("$.tags[1]").value("jpa"))
                .andExpect(jsonPath("$.solvedOn").value("2026-12-14"));
        read(me, BUGS).andExpect(jsonPath("$[0].tags[0]").value("spring"));
        // PUT substitui tudo: o que não veio volta ao vazio.
        replace(me, BUGS + "/" + second, bug("Segundo", ""))
                .andExpect(jsonPath("$.solution").value(""))
                .andExpect(jsonPath("$.solvedOn").doesNotExist())
                .andExpect(jsonPath("$.tags").isEmpty());

        remove(me, BUGS + "/" + second).andExpect(status().isNoContent());
        read(me, BUGS).andExpect(jsonPath("$.length()").value(1));
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "{\"title\":\"x\"}",
        "{\"title\":\"\",\"problem\":\"p\"}",
        "{\"title\":\"x\",\"problem\":\"p\",\"tags\":[\"a\",\"a\"]}",
        "{\"title\":\"x\",\"problem\":\"p\",\"tags\":[\"\"]}",
        "{\"title\":\"x\",\"problem\":\"p\",\"tags\":[null]}",
        "{\"title\":\"x\",\"problem\":\"p\",\"tags\":[\"1234567890123456789012345678901\"]}",
        "{\"title\":\"x\",\"problem\":\"p\",\"tags\":[\"1\",\"2\",\"3\",\"4\",\"5\",\"6\",\"7\",\"8\",\"9\"]}",
        "{\"title\":\"x\",\"problem\":\"p\",\"solvedOn\":\"+999999999-01-01\"}",
        "{\"title\":\"x\",\"problem\":\"p\",\"code\":\"\\u0000\"}",
        "{\"title\":\"x\",\"problem\":\"\\ud800\"}",
        "{\"title\":\"x\",\"problem\":\"p\",\"userId\":\"1\"}"
    })
    void refusesABadBug(String json) throws Exception {
        create(registerUser(), BUGS, json).andExpect(status().isBadRequest());
    }

    @Test
    void refusesTextsAndBodiesThatAreTooLong() throws Exception {
        TestSession me = registerUser();

        create(me, BUGS, bug("x".repeat(161), "")).andExpect(status().isBadRequest());
        create(me, BUGS, bug("x", ",\"code\":\"" + "a".repeat(8001) + "\"")).andExpect(status().isBadRequest());
        create(me, BUGS, bug("x", ",\"code\":\"" + "a".repeat(1_100_000) + "\""))
                .andExpect(status().isContentTooLarge())
                .andExpect(jsonPath("$.title").value("Conteúdo grande demais"));
    }

    @Test
    void anIdeaBecomesAProjectAndSurvivesItsRemoval() throws Exception {
        TestSession me = registerUser();
        String id = idOf(me, IDEAS, idea(",\"stack\":[\"React\",\"Spring\"]"));
        read(me, IDEAS)
                .andExpect(jsonPath("$[0].description").value(""))
                .andExpect(jsonPath("$[0].stack[1]").value("Spring"))
                .andExpect(jsonPath("$[0].projectId").doesNotExist());

        String project = project(me);
        String linked = ",\"projectId\":\"" + project + "\"";
        replace(me, IDEAS + "/" + id, idea(linked)).andExpect(jsonPath("$.projectId").value(project));
        String entry = idOf(me, BUGS, bug("Ligado", linked));

        remove(me, "/api/v1/projects/" + project).andExpect(status().isNoContent());
        read(me, IDEAS)
                .andExpect(jsonPath("$[0].id").value(id))
                .andExpect(jsonPath("$[0].projectId").doesNotExist());
        read(me, BUGS)
                .andExpect(jsonPath("$[0].id").value(entry))
                .andExpect(jsonPath("$[0].projectId").doesNotExist());

        remove(me, IDEAS + "/" + id).andExpect(status().isNoContent());
        read(me, IDEAS).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void refusesABadIdea() throws Exception {
        TestSession me = registerUser();

        create(me, IDEAS, "{\"title\":\" \"}").andExpect(status().isBadRequest());
        create(me, IDEAS, idea(",\"description\":\"" + "a".repeat(2001) + "\"")).andExpect(status().isBadRequest());
        create(me, IDEAS, idea(",\"stack\":[\"\"]")).andExpect(status().isBadRequest());
        create(me, IDEAS, idea(",\"stack\":[\"1\",\"2\",\"3\",\"4\",\"5\",\"6\",\"7\",\"8\",\"9\",\"10\",\"11\"]"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void nobodyElseSeesMyNotesOrLinksToMyProject() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String myProject = project(me);
        String linked = ",\"projectId\":\"" + myProject + "\"";
        String myBug = idOf(me, BUGS, bug("Meu", ""));
        String myIdea = idOf(me, IDEAS, idea(""));
        String theirBug = idOf(other, BUGS, bug("Dele", ""));
        String theirIdea = idOf(other, IDEAS, idea(""));

        read(other, BUGS).andExpect(jsonPath("$.length()").value(1));
        replace(other, BUGS + "/" + myBug, bug("x", "")).andExpect(status().isNotFound());
        replace(other, IDEAS + "/" + myIdea, idea("")).andExpect(status().isNotFound());
        remove(other, BUGS + "/" + myBug).andExpect(status().isNotFound());
        remove(other, IDEAS + "/" + myIdea).andExpect(status().isNotFound());
        create(other, BUGS, bug("x", linked)).andExpect(status().isNotFound());
        create(other, IDEAS, idea(linked)).andExpect(status().isNotFound());
        replace(other, BUGS + "/" + theirBug, bug("x", linked)).andExpect(status().isNotFound());
        replace(other, IDEAS + "/" + theirIdea, idea(linked)).andExpect(status().isNotFound());
        read(me, BUGS).andExpect(jsonPath("$[0].title").value("Meu"));
        mvc.perform(get(BUGS)).andExpect(status().isUnauthorized());
        mvc.perform(get(IDEAS)).andExpect(status().isUnauthorized());
    }
}
