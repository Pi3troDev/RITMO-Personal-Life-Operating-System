package br.com.pietroalves.dev.ritmo.architecture;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;
import org.springframework.beans.factory.annotation.Autowired;

/**
 * Testes que protegem a arquitetura MVC em camadas. Se alguém, no futuro, fizer um controller falar
 * direto com o banco, este teste quebra o build.
 *
 * <pre>
 *   Controller  →  Service  →  Repository  →  Entity (Model)
 *   (HTTP)         (regras)     (banco)
 * </pre>
 */
@AnalyzeClasses(packages = "br.com.pietroalves.dev.ritmo", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    @ArchTest
    static final ArchRule controllersDoNotTouchRepositories = noClasses()
            .that().haveSimpleNameEndingWith("Controller")
            .should().dependOnClassesThat().haveSimpleNameEndingWith("Repository")
            .because("controller só recebe HTTP e delega ao service");

    @ArchTest
    static final ArchRule controllersDoNotExposeEntities = noClasses()
            .that().haveSimpleNameEndingWith("Controller")
            .should().dependOnClassesThat().areAnnotatedWith(jakarta.persistence.Entity.class)
            .because("a API devolve DTOs, nunca entidades do banco (evita vazar campos como o hash da senha)");

    @ArchTest
    static final ArchRule servicesDoNotKnowControllers = noClasses()
            .that().haveSimpleNameEndingWith("Service")
            .should().dependOnClassesThat().haveSimpleNameEndingWith("Controller")
            .because("a dependência vai de cima para baixo, nunca ao contrário");

    @ArchTest
    static final ArchRule repositoriesAreOnlyUsedByTheBusinessLayer = classes()
            .that().haveSimpleNameEndingWith("Repository")
            .should().onlyBeAccessed().byClassesThat().haveSimpleNameEndingWith("Service")
            .orShould().onlyBeAccessed().byClassesThat().haveSimpleNameEndingWith("Initializer")
            .orShould().onlyBeAccessed().byClassesThat().haveSimpleNameEndingWith("Repository")
            .because("o acesso a dados passa pelas regras de negócio");

    @ArchTest
    static final ArchRule restControllersAreNamedController = classes()
            .that().areAnnotatedWith(org.springframework.web.bind.annotation.RestController.class)
            .should().haveSimpleNameEndingWith("Controller");

    // Dentro de cada assunto, a pasta diz a camada.

    @ArchTest
    static final ArchRule controllersLiveInControllerFolders = classes()
            .that().haveSimpleNameEndingWith("Controller")
            .should().resideInAPackage("..controller..");

    @ArchTest
    static final ArchRule servicesLiveInServiceFolders = classes()
            .that().haveSimpleNameEndingWith("Service")
            .and().resideOutsideOfPackage("..security..")
            .should().resideInAPackage("..service..");

    @ArchTest
    static final ArchRule repositoriesLiveInRepositoryFolders = classes()
            .that().haveSimpleNameEndingWith("Repository")
            .should().resideInAPackage("..repository..");

    @ArchTest
    static final ArchRule entitiesLiveInModelFolders = classes()
            .that().areAnnotatedWith(jakarta.persistence.Entity.class)
            .should().resideInAPackage("..model..");

    @ArchTest
    static final ArchRule requestsAndResponsesLiveInDtoFolders = classes()
            .that().haveSimpleNameEndingWith("Request")
            .or().haveSimpleNameEndingWith("Response")
            .and().areTopLevelClasses()
            .and().resideOutsideOfPackage("..common..")
            .should().resideInAPackage("..dto..");

    @ArchTest
    static final ArchRule noFieldInjection = noClasses()
            .should().dependOnClassesThat().areAssignableTo(Autowired.class)
            .because("usamos injeção por construtor: testável e imutável");
}
