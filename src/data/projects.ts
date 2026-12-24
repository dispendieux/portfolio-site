export type Project = {
  slug: string;
  name: string;
  tagline: string;
  status: "live" | "wip";
  repo?: string;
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
    status: "live",
    repo: "https://github.com/dispendieux/portfolio-site",
    tags: ["Astro", "Caddy", "Docker", "CSP stricte", "OWASP ZAP"],
    context: "Un site vitrine est une surface d'attaque comme une autre. Celui-ci est traité comme un service de production.",
    built: [
      "Site statique, zéro JavaScript envoyé au navigateur : la CSP interdit tout script",
      "Conteneur Caddy non root, système de fichiers en lecture seule",
      "Contrôlé par secure-pipeline à chaque push, puis scanné en ligne par OWASP ZAP",
      "Image signée (Sigstore, sans clé) avec son SBOM CycloneDX attesté, publiée sur ghcr.io",
      "Le serveur vérifie la signature et l'identité exacte du workflow avant de lancer quoi que ce soit, avec retour arrière automatique",
      "HTTPS automatique (Let's Encrypt), HSTS, CSP stricte, en-têtes de sécurité y compris sur les pages d'erreur",
    ],
    decisions: [
      { choice: "Zéro JavaScript", why: "Pas de script, pas de XSS exploitable, et une CSP qui peut le garantir." },
      { choice: "Déployer par empreinte (digest), jamais par tag", why: "Le serveur lance exactement l'image testée et signée, octet pour octet." },
      { choice: "Clé de déploiement à commande forcée", why: "Si la clé fuit, elle ne sait faire qu'une chose : déployer une image signée par ce dépôt." },
    ],
    proof: [
      "Chaîne complète au vert : scans, build, signature, déploiement, attaque ZAP",
      "ZAP a trouvé des pages 404 sans en-têtes de sécurité : corrigé et ajouté aux tests",
    ],
  },
  {
    slug: "infra-vps",
    name: "infra-vps",
    tagline: "Un VPS durci et reconstruit en une commande : Ansible, Caddy, Docker, supervision.",
    status: "live",
    repo: "https://github.com/dispendieux/infra-vps",
    tags: ["Ansible", "Debian", "nftables", "Caddy", "Wazuh agent"],
    context: "La partie « Ops » du DevSecOps : un serveur décrit en code, durci, mesuré et surveillé.",
    built: [
      "Rôles Ansible sans dépendance externe : utilisateur admin, SSH, sysctl, pare-feu nftables, fail2ban, Docker, site, déploiement",
      "SSH par clé uniquement, root fermé, échange de clés post-quantique (ML-KEM)",
      "Pare-feu en liste blanche avec limite de connexions SSH par IP, fail2ban avec bannissement progressif",
      "Mises à jour de sécurité automatiques, journal d'audit, journaux persistants",
      "Agent Wazuh relié au SOC de mon homelab par un tunnel WireGuard dédié : SSH, fail2ban et accès au site remontent au SIEM",
      "Un second tunnel WireGuard « road-warrior » qui relaie l'administration du homelab (Proxmox, Wazuh) depuis mon téléphone, masqué derrière le VPS, sans exposer le lab ni toucher à mon VPN anonyme",
      "Corrections de l'audit CIS Debian 13 : règles auditd, intégrité des fichiers (AIDE), sudo journalisé, su réservé ; écarts acceptés documentés",
      "Un minuteur qui publie chaque heure les menaces bloquées (totaux uniquement), affichées sur ce site",
    ],
    decisions: [
      { choice: "Tester sur un vrai Debian 13 en CI", why: "Chaque push rejoue le playbook dans un conteneur systemd, vérifie qu'un second passage ne change rien, puis l'attaque." },
      { choice: "Ne pas vider les règles du pare-feu", why: "Une table nftables dédiée : les règles de Docker survivent aux mises à jour." },
    ],
    proof: [
      "Tests d'attaque en CI : connexion root refusée, mots de passe refusés, l'attaquant est banni par fail2ban",
      "Appliqué sur le serveur réel : 0 échec",
      "Test du tunnel en CI : l'agent atteint le SIEM, mais un lab compromis ne peut ni pinger ni joindre le SSH du serveur",
      "Test du tunnel d'administration en CI : accès limité au seul téléphone, masquage du relais vérifié, le tunnel du SIEM reste intact",
    ],
  },
  {
    slug: "vpn-lab",
    name: "vpn-lab",
    tagline: "Mon propre VPN : tunnel WireGuard, kill switch, administration via Tor uniquement, et mode camouflé.",
    status: "live",
    tags: ["WireGuard", "Tor", "nftables", "Unbound", "Xray / Reality"],
    context:
      "Comprendre un VPN de l'intérieur plutôt que d'en acheter un : le construire, le verrouiller, puis vérifier qu'il ne fuit pas, ni en IPv4, ni en IPv6, ni par le DNS.",
    built: [
      "Un serveur Debian dont le port SSH est fermé au public : l'administration passe uniquement par un service caché Tor",
      "Un tunnel WireGuard IPv4 + IPv6 pour PC et téléphone, avec création et révocation d'appareils en une commande",
      "Un résolveur DNS Unbound qui bloque environ 349 000 domaines de pubs et de traqueurs",
      "Une sortie chaînée vers un VPN partagé, avec kill switch côté serveur",
      "Un tunnel camouflé (Xray, VLESS + Reality) qui ressemble à du HTTPS normal pour les réseaux qui bloquent les VPN",
      "Sauvegarde chiffrée (age), redémarrage automatique de nuit après mise à jour, script de vérification en un clic",
    ],
    decisions: [
      { choice: "Tester l'accès Tor avant de fermer la porte", why: "Le script de verrouillage refuse de tourner si on n'est pas déjà connecté par Tor : impossible de s'enfermer dehors." },
      { choice: "Kill switch des deux côtés", why: "Si un tunnel tombe, le trafic s'arrête au lieu de sortir en clair." },
      { choice: "Être honnête sur les limites", why: "Un VPN perso protège la vie privée, il ne rend pas anonyme : d'où la chaîne vers un VPN partagé et Tor pour le reste." },
    ],
    proof: [
      "Coupures provoquées exprès : plus aucune page ne charge, puis tout revient",
      "Aucune fuite IPv4, IPv6, DNS ou WebRTC constatée, sur PC et téléphone",
      "Une clé exposée sur une capture d'écran : appareil révoqué et remplacé, leçon documentée",
    ],
  },
  {
    slug: "homelab-soc",
    name: "homelab-soc",
    tagline: "Un mini-SOC sur un vieux portable : Proxmox, réseaux segmentés, SIEM Wazuh, et des attaques rejouées puis détectées.",
    status: "wip",
    tags: ["Proxmox VE", "Wazuh", "Sysmon", "Active Directory", "Segmentation", "MITRE ATT&CK"],
    context:
      "Un analyste SOC passe ses journées à lire des alertes, enquêter et rédiger. La meilleure preuve que je sais le faire, c'est de l'avoir déjà fait : construire l'infrastructure, l'attaquer, détecter et documenter.",
    built: [
      "Un ThinkPad transformé en hyperviseur Proxmox VE 9.3, installé sans clé USB (démarrage réseau depuis le disque Windows)",
      "Deux réseaux internes isolés : « SOC / Services » et « Victimes », routés et NATés par l'hôte",
      "Pare-feu Proxmox en liste blanche : une victime ne peut parler qu'à l'attaquant et au SIEM",
      "Wazuh 4.14 tout-en-un (indexer, manager, dashboard), dimensionné pour 6 Go de RAM",
      "Un conteneur LXC non privilégié avec Docker et Uptime Kuma pour superviser le lab",
      "Premier agent en production : le serveur de ce site, relié par un tunnel WireGuard dédié",
      "Une victime web DVWA (conteneur isolé, sauvegarde « propre » pour revenir en arrière) et un attaquant Kali sur mon réseau, qui ne voit que la zone victimes",
      "Une victime Windows 10 instrumentée avec Sysmon (config SwiftOnSecurity : visibilité fine sur les processus, lignes de commande et le registre), isolée elle aussi dans la zone victimes",
      "Un contrôleur de domaine Windows Server 2022 (domaine corp.lab) avec comptes de test, politiques d'audit avancées par GPO et agent Wazuh, pour rejouer la chaîne d'attaque Active Directory (spraying → Kerberoasting → DCSync)",
      "Des règles de détection maison, testées avec wazuh-logtest puis en rejouant l'attaque",
      "Accès distant au lab depuis le téléphone : un tunnel WireGuard « road-warrior » relayé par le serveur du site me donne Proxmox et Wazuh de n'importe où, sans ouvrir le lab sur Internet",
    ],
    decisions: [
      { choice: "Router plutôt que ponter", why: "En Wi-Fi, une seule adresse MAC est acceptée : l'hôte devient routeur, comme une box à la maison." },
      { choice: "Séparer SOC et victimes", why: "Comme en entreprise : une victime compromise ne doit jamais pouvoir atteindre le SIEM." },
      { choice: "Versions fixées, jamais latest", why: "« latest » pointait vers une version abandonnée : savoir exactement ce qui tourne, c'est la base." },
      { choice: "Accès distant par le serveur du site, pas par mon VPN perso", why: "Administrer le lab de n'importe où sans jamais relier mon identité à mon VPN anonyme : les deux mondes restent séparés." },
    ],
    proof: [
      "Seize rapports d'analyse : quatre tirés des vraies alertes du serveur de production, douze issus d'attaques rejouées dans le lab (web, Windows et Active Directory)",
      "Côté web (DVWA) : scan réseau, force brute SSH, web shell, injection SQL, XSS et traversée de répertoire — six scénarios détectés, par des règles maison ou natives",
      "Côté Windows (Sysmon) : PowerShell encodé (T1059.001), création d'un compte admin (T1136.001) et persistance par clé de registre (T1547.001) — trois scénarios détectés nativement",
      "Côté Active Directory (DC corp.lab) : chaîne complète password spraying (T1110.003), Kerberoasting (T1558.003) et DCSync (T1003.006) — trois scénarios rejoués et détectés par des règles maison (100200/100210/100220)",
      "Dix règles de détection maison, écrites puis validées en rejouant l'attaque — dont deux détections AD débloquées par une vraie investigation du moteur de règles Wazuh (court-circuit par une règle native) ; un mot de passe vu sur une capture considéré compromis et changé aussitôt",
    ],
  },
];
