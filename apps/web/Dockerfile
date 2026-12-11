# syntax=docker/dockerfile:1
#
# Imagem do front do RITMO: compila o React (Vite) e serve os arquivos estáticos com nginx.
# O nginx também repassa /api para o backend, então navegador e API ficam na MESMA origem
# (o cookie do refresh token funciona sem CORS).
#
# Construir (a partir da RAIZ do repositório, pois o front usa packages/shared):
#   docker build -f apps/web/Dockerfile -t ritmo-web .

# ---------- 1) build ----------
FROM node:22-alpine AS build
WORKDIR /repo

# Primeiro só os manifestos, para reaproveitar o cache do "npm ci".
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN npm ci --ignore-scripts

COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/web apps/web
RUN npm run build -w @ritmo/web

# ---------- 2) runtime ----------
# "unprivileged": o nginx roda sem root e escuta na porta 8080.
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
