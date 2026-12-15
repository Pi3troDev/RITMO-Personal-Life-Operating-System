package br.com.pietroalves.dev.ritmo.devspace.dto;

import java.util.List;

/** O que qualquer pessoa vê. Sem e-mail, sem ids e sem nada que não tenha sido escolhido. */
public record PublicPortfolio(
        String displayName,
        String headline,
        String bio,
        String githubUrl,
        String linkedinUrl,
        List<Skill> skills,
        List<Work> projects) {

    /** Uma habilidade marcada como "já sei". */
    public record Skill(String area, String name) {}

    /** Um projeto escolhido pelo dono. */
    public record Work(String name, String description, String siteUrl, String repositoryUrl) {}
}
