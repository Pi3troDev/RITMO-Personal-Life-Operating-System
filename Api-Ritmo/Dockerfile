# syntax=docker/dockerfile:1
#
# Imagem da API do RITMO em dois estágios:
#   1) "build"   - JDK completo + Maven compilam e empacotam o .jar (esta imagem é descartada);
#   2) "runtime" - só o JRE + o .jar, rodando com um usuário SEM privilégios. Menos coisa dentro da
#                  imagem = menos superfície de ataque e imagem menor.
#
# Construir (dentro de Api-Ritmo):  docker build -t ritmo-api .

# ---------- 1) build ----------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace

# Copiamos primeiro só o que define as dependências: enquanto o pom.xml não mudar, o Docker
# reaproveita esta camada e não baixa tudo de novo a cada alteração de código.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

COPY src/ src/
# Os testes rodam no CI (precisam de Docker); aqui só empacotamos.
RUN ./mvnw -B -q -DskipTests -Djacoco.skip=true -Dcheckstyle.skip=true package \
    && mkdir -p /workspace/extracted \
    && java -Djarmode=tools -jar target/*.jar extract --layers --destination /workspace/extracted

# ---------- 2) runtime ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

# Usuário comum: se alguém invadir a aplicação, não é "root" dentro do container.
RUN groupadd --system --gid 10001 ritmo \
    && useradd --system --uid 10001 --gid ritmo --no-create-home --shell /usr/sbin/nologin ritmo

# O jar "em camadas": as bibliotecas (que mudam pouco) ficam numa camada separada do nosso código.
COPY --from=build --chown=ritmo:ritmo /workspace/extracted/dependencies/ ./
COPY --from=build --chown=ritmo:ritmo /workspace/extracted/spring-boot-loader/ ./
COPY --from=build --chown=ritmo:ritmo /workspace/extracted/snapshot-dependencies/ ./
COPY --from=build --chown=ritmo:ritmo /workspace/extracted/application/ ./

USER ritmo
EXPOSE 8080

# Limites sensatos de memória para container; o resto vem das variáveis de ambiente (ver README).
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

ENTRYPOINT ["java", "-jar", "/app/RITMO-System-0.0.1-SNAPSHOT.jar"]
