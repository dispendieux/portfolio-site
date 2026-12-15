# --- Build : génère le site statique ---
FROM node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY astro.config.mjs ./
COPY src ./src
COPY public ./public
# Le jeton GitHub de la CI (lecture seule, éphémère) est monté comme SECRET de build :
# il sert à lire l'état des pipelines et n'est jamais écrit dans une couche de l'image.
RUN --mount=type=secret,id=gh_token \
    GITHUB_TOKEN="$(cat /run/secrets/gh_token 2>/dev/null || true)" npm run build

# --- Exécution : Caddy seul, non root, sans shell nécessaire ---
FROM caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0
LABEL org.opencontainers.image.source="https://github.com/dispendieux/portfolio-site" \
      org.opencontainers.image.description="Portfolio de Yusei : site statique zéro JS servi par Caddy non root"
ENV XDG_DATA_HOME=/tmp/caddy/data XDG_CONFIG_HOME=/tmp/caddy/config
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build --chown=root:root /app/dist /srv
USER 65534:65534
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO /dev/null http://127.0.0.1:8080/ || exit 1
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
