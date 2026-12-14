export type Project = {
  slug: string;
  name: string;
  tagline: string;
  status: "live" | "wip";
  repo: string;
  tags: string[];
  context: string;
  built: string[];
  decisions: { choice: string; why: string }[];
  proof: string[];
};

export const projects: Project[] = [
  {
    slug: "secure-pipeline",
    name: "secure-pipeline",
    tagline: "Une chaîne CI/CD DevSecOps réutilisable qui bloque le merge au premier problème grave.",
    status: "live",
    repo: "https://github.com/dispendieux/secure-pipeline",
    tags: ["GitHub Actions", "Gitleaks", "Semgrep", "Trivy", "OPA / Rego", "Sigstore"],
    context:
      "Lancer des scanners est facile. Les rendre fiables, impossibles à contourner et sûrs eux-mêmes l'est beaucoup moins : en mars 2026, Trivy a été piégé pour voler les secrets des pipelines qui l'utilisaient.",
    built: [
      "Un workflow réutilisable : secrets, code, dépendances, IaC et workflows contrôlés en parallèle",
      "Trivy installé depuis le binaire, empreinte SHA-256 et signature Sigstore vérifiées contre l'identité exacte du workflow de release",
      "Des politiques Rego (Conftest) avec 16 tests unitaires : actions épinglées par SHA, pas de pull_request_target, pas de conteneur root",
      "Des règles Semgrep maison, dont deux nées de faux négatifs constatés sur vuln-lab",
    ],
    decisions: [
      { choice: "SHA de commit plutôt que tags", why: "Un tag se déplace, un SHA non. C'est exactement ce qui a été exploité sur trivy-action." },
      { choice: "Binaire vérifié plutôt qu'action tierce", why: "Une dépendance devient un artefact signé, pas un script exécuté en confiance." },
      { choice: "permissions: {} par défaut", why: "Un job de scan n'a besoin d'aucun secret : en cas de compromission, il n'y a rien à voler." },
    ],
    proof: ["Premier run rouge, corrigé, puis vert", "Page dédiée à l'incident Trivy : chronologie et contre-mesures"],
  },
  {
    slug: "vuln-lab",
    name: "vuln-lab",
    tagline: "Une API volontairement vulnérable : pipeline rouge, tri des findings, corrections, pipeline vert.",
    status: "live",
    repo: "https://github.com/dispendieux/vuln-lab",
    tags: ["Node.js", "Express", "Tri", "OWASP Top 10", "CVSS"],
    context:
      "Montrer que je sais interpréter les résultats des scanners, pas seulement les lancer : distinguer le vrai du bruit, prioriser selon l'exploitabilité réelle, et chercher ce que les outils ne voient pas.",
    built: [
      "Une API de notes avec 7 failles plantées : injection SQL, XSS, injection de commande, IDOR, secret JWT, dépendances, conteneur root",
      "Un faux secret poussé puis « supprimé », retrouvé par Gitleaks dans l'historique",
      "Un commit par correction, et l'historique nettoyé comme dans un vrai incident",
    ],
    decisions: [
      { choice: "Ma propre appli plutôt qu'un clone de Juice Shop", why: "Chaque décision de tri est la mienne et je peux la justifier ligne par ligne." },
      { choice: "Ajouter des règles plutôt qu'abaisser le seuil", why: "Corriger les faux négatifs sans noyer l'équipe sous le bruit." },
    ],
    proof: ["22 alertes brutes → 9 problèmes réels, 1 faux positif, 2 failles manquées par les outils", "Registre de tri complet (TRIAGE.md)"],
  },
  {
    slug: "portfolio-site",
    name: "portfolio-site",
    tagline: "Ce site : déployé seulement si tous les scans passent, sans une ligne de JavaScript.",
    status: "wip",
    repo: "https://github.com/dispendieux/portfolio-site",
    tags: ["Astro", "Caddy", "Docker", "CSP stricte", "OWASP ZAP"],
    context: "Un site vitrine est une surface d'attaque comme une autre. Celui-ci est traité comme un service de production.",
    built: [
      "Site statique, zéro JavaScript envoyé au navigateur : la CSP interdit tout script",
      "Conteneur Caddy non root, système de fichiers en lecture seule",
      "Contrôlé par secure-pipeline à chaque push, puis scanné en ligne par OWASP ZAP",
    ],
    decisions: [{ choice: "Zéro JavaScript", why: "Pas de script, pas de XSS exploitable, et une CSP qui peut le garantir." }],
    proof: ["Déploiement sur le VPS en cours"],
  },
  {
    slug: "infra-vps",
    name: "infra-vps",
    tagline: "Un VPS durci et reconstruit en une commande : Ansible, Caddy, Docker, supervision.",
    status: "wip",
    repo: "https://github.com/dispendieux/infra-vps",
    tags: ["Ansible", "Debian", "nftables", "Caddy", "Wazuh agent"],
    context: "La partie « Ops » du DevSecOps : un serveur décrit en code, durci, mesuré et surveillé.",
    built: ["En préparation"],
    decisions: [],
    proof: [],
  },
  {
    slug: "homelab-soc",
    name: "homelab-soc",
    tagline: "Cluster Proxmox, SOC Wazuh et VPN : détection et scénarios MITRE ATT&CK rejoués.",
    status: "wip",
    repo: "https://github.com/dispendieux/homelab-soc",
    tags: ["Proxmox", "Wazuh", "VPN", "MITRE ATT&CK"],
    context: "Le côté Blue Team : collecter, détecter, et vérifier que la détection fonctionne vraiment.",
    built: ["En préparation"],
    decisions: [],
    proof: [],
  },
];
