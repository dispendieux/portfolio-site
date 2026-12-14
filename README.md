# portfolio-site

Le site portfolio de **Yusei** : un « poste SOC » sombre et néon qui présente mes projets DevSecOps comme des dossiers d'enquête.

## Ce qui le rend différent

| Choix | Pourquoi |
|---|---|
| **Zéro JavaScript** | Pas de script = pas de XSS possible côté navigateur. La CSP l'impose : `script-src 'none'`. |
| **Aucun style inline** | `style-src 'self'` sans `unsafe-inline` : même une injection HTML ne peut pas changer l'apparence. |
| **Panneau de posture** | Au build, le site lit l'état CI de mes dépôts via l'API GitHub. Rebuild quotidien. |
| **Conteneur durci** | Caddy non root (uid 65534), système de fichiers en lecture seule, `cap_drop: ALL`, limites mémoire/CPU/PIDs. |
| **Images épinglées par digest** | `node:22-alpine@sha256:…` et `caddy:2-alpine@sha256:…` : personne ne peut changer l'image derrière mon dos. |

## Pipeline

1. **security** : le workflow réutilisable [secure-pipeline](https://github.com/dispendieux/secure-pipeline), épinglé par SHA (Gitleaks, Semgrep, Trivy vérifié par cosign, Conftest, actionlint, zizmor).
2. **build** : construit l'image, la lance en lecture seule, puis vérifie en vrai les en-têtes de sécurité, l'utilisateur non root, l'absence de `<script>` et la page 404.

Le déploiement sur le VPS (dépôt `infra-vps`) n'aura lieu que si ces deux étapes sont vertes, puis un scan DAST OWASP ZAP visera le site en ligne.

## Lancer en local

```bash
npm ci && npm run dev          # développement
docker compose up --build      # version durcie sur http://127.0.0.1:8080
```

## Stack

Astro 7 (sortie statique), JetBrains Mono + Space Grotesk auto-hébergées, Caddy 2.
