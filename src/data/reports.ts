// Rapports d'analyse rédigés à partir des vraies alertes Wazuh (serveur de ce site et homelab).
// Heures en heure de Paris. Aucune adresse interne du lab n'est publiée.

export type Report = {
  slug: string;
  id: string;
  title: string;
  date: string;
  severity: "info" | "faible" | "moyenne" | "élevée";
  verdict: string;
  tags: string[];
  summary: string;
  context: string;
  timeline: { t: string; e: string }[];
  investigation: { q: string; a: string }[];
  mitre: { id: string; name: string; note: string }[];
  actions: string[];
  lesson: string;
};

export const reports: Report[] = [
  {
    slug: "ir-001-mode-promiscuite",
    id: "IR-001",
    title: "16 alertes de niveau 10 « mode promiscuité » : un attaquant qui écoute le réseau ?",
    date: "15 décembre 2026",
    severity: "info",
    verdict: "Faux positif : déploiements du site",
    tags: ["Wazuh 80710", "auditd", "Docker", "Corrélation CI", "Tuning"],
    summary:
      "Seize alertes de niveau 10, les plus graves de la journée, signalent une interface réseau passée en mode promiscuité. Elles tombent toutes au moment exact où ma CI déploie le site : Docker recrée le conteneur et branche une nouvelle interface virtuelle. Verdict : faux positif. La correction : une règle locale qui le fait taire sans aveugler la détection d'une vraie écoute.",
    context:
      "Une interface en mode promiscuité accepte tous les paquets qui passent, pas seulement ceux qui lui sont destinés. C'est ce que fait un outil d'écoute comme tcpdump : MITRE le classe en T1040 (Network Sniffing). Sur un serveur web, ce n'est pas censé arriver, d'où le niveau 10 de Wazuh.",
    timeline: [
      { t: "05:15", e: "Connexion SSH (×3), premier sudo du compte (5403), 2 alertes 80710, fin de session 15 s plus tard" },
      { t: "07:24", e: "Même séquence : SSH, sudo vers root, 2 alertes 80710, déconnexion" },
      { t: "19:03 → 20:41", e: "Six fois la même séquence, à quelques minutes d'intervalle" },
      { t: "Total", e: "8 séquences identiques, 16 alertes 80710, 0 action suspecte entre la connexion et la déconnexion" },
      { t: "22:02 / 22:06", e: "Règle 100100 en place : deux déploiements, 4 alertes classées en niveau 3, aucune nouvelle alerte de niveau 10" },
    ],
    investigation: [
      {
        q: "Est-ce une vraie session humaine ?",
        a: "Non. Chaque séquence dure environ 15 secondes et suit exactement le même ordre : authentification par clé, sudo vers root, interface en promiscuité, déconnexion. Un humain ne fait pas huit fois la même chose à la seconde près.",
      },
      {
        q: "Qui se connecte ?",
        a: "J'ai comparé les heures avec l'historique GitHub Actions de portfolio-site (en UTC, donc une heure de moins). Les 8 séquences tombent 2 à 3 minutes après le lancement d'un run de CI : 04:13, 06:21 (rebuild quotidien), 18:01, 18:05, 18:45, 18:57, 19:07 et 19:39 UTC. C'est le job de déploiement, qui se connecte avec le compte deploy.",
      },
      {
        q: "Pourquoi un sudo vers root ?",
        a: "Par conception : la clé de déploiement est bridée par une commande forcée. Elle ne peut lancer qu'un seul script, deploy-site, via sudo. Ce script vérifie la signature de l'image, puis recrée le conteneur.",
      },
      {
        q: "Pourquoi le mode promiscuité ?",
        a: "Quand Docker recrée le conteneur, il crée une interface virtuelle (veth) et la branche sur son pont réseau. Le noyau passe alors cette interface en mode promiscuité, ce qui est normal pour un port de pont, et l'audit du noyau le signale. Il y a deux événements par déploiement : l'interface du nouveau conteneur qui arrive et celle de l'ancien qui part. Le détail d'une alerte le confirme : dev=vethde59307, et le programme à l'origine est comm=\"dockerd\" (/usr/bin/dockerd).",
      },
      {
        q: "Faut-il simplement désactiver la règle ?",
        a: "Non. Une vraie écoute sur l'interface publique ou sur le tunnel du SOC doit rester une alerte de niveau 10. Je ne baisse le niveau que pour les interfaces dont le nom commence par veth, c'est-à-dire celles de Docker.",
      },
    ],
    mitre: [
      { id: "T1040", name: "Network Sniffing", note: "Technique visée par la règle 80710, écartée ici" },
    ],
    actions: [
      "Fait : règle locale 100100 sur le manager, enfant de 80710, niveau 3 si l'interface s'appelle veth*, niveau 10 conservé pour toutes les autres",
      "Vérifié en conditions réelles : déploiement relancé, alertes passées de 10 à 3, détection conservée pour les autres interfaces",
      "Piste suivante : une règle qui corrèle les déploiements (connexion du compte deploy, puis sudo deploy-site) pour les étiqueter automatiquement",
    ],
    lesson:
      "Une alerte grave n'est pas forcément un incident : il faut la relier à ce qui se passait réellement à ce moment-là. Et on règle un faux positif de façon chirurgicale, sans désactiver la détection.",
  },
  {
    slug: "ir-002-bots-ssh",
    id: "IR-002",
    title: "33 tentatives SSH en une journée : le bruit de fond d'Internet",
    date: "15 décembre 2026",
    severity: "faible",
    verdict: "Bruit de fond : contrôles efficaces",
    tags: ["Wazuh 5718", "Wazuh 5710", "sshd", "fail2ban", "Force brute"],
    summary:
      "En une journée, des robots ont tenté 33 fois d'entrer par SSH : connexions en root, comptes inventés, connexions coupées net. Aucune n'a réussi, et aucune n'avait la moindre chance : le serveur n'accepte que les clés, et seulement pour un compte précis. Toutes les connexions réussies de la journée sont les miennes ou celles de ma CI.",
    context:
      "Toute adresse IP publique est scannée en permanence par des robots qui essaient des identifiants courants. Le serveur n'accepte que l'authentification par clé, root est interdit, et fail2ban bannit les adresses trop insistantes.",
    timeline: [
      { t: "05:16", e: "Première tentative, 5 minutes après l'installation de l'agent" },
      { t: "05:16 → 19:17", e: "14 connexions avec un compte refusé (5718), 5 avec un compte inexistant (5710), 14 connexions coupées (5740/5762)" },
      { t: "Rythme", e: "Une à trois tentatives par heure, jamais en rafale : des scans larges, pas une attaque ciblée" },
      { t: "Bilan", e: "0 authentification réussie par un tiers, 0 alerte de force brute corrélée (5712/5720)" },
    ],
    investigation: [
      {
        q: "Une de ces tentatives a-t-elle réussi ?",
        a: "Non. Les 25 authentifications réussies de la journée correspondent toutes à des événements connus : 24 aux 8 déploiements (voir IR-001) et 1 à mon passage Ansible pendant l'installation de l'agent.",
      },
      {
        q: "Que cherchent ces robots ?",
        a: "« Compte refusé » veut dire qu'ils essaient un compte qui existe mais n'a pas le droit de se connecter en SSH, typiquement root. « Compte inexistant » trahit un dictionnaire de noms courants. Les connexions coupées viennent de scanners qui relèvent la bannière SSH puis raccrochent.",
      },
      {
        q: "Est-ce une attaque ciblée ?",
        a: "Rien ne l'indique : peu d'essais, étalés sur la journée, avec des noms génériques. Une attaque ciblée viserait mon vrai compte d'administration, insisterait, ou passerait par le site web.",
      },
      {
        q: "Pourquoi si peu de tentatives ?",
        a: "fail2ban coupe l'accès aux adresses insistantes, donc Wazuh ne voit que les premiers essais de chaque robot. Sans l'authentification par mot de passe, ces essais sont de toute façon voués à l'échec.",
      },
    ],
    mitre: [
      { id: "T1110.001", name: "Brute Force : Password Guessing", note: "Comptes root et noms courants" },
      { id: "T1595", name: "Active Scanning", note: "Connexions ouvertes puis coupées pour lire la bannière" },
    ],
    actions: [
      "Aucune action d'urgence : les contrôles ont fonctionné",
      "Superviser le vrai signal d'alarme : une authentification réussie hors des comptes et des heures attendus",
      "Ajouter les journaux de bannissement de fail2ban à un tableau de bord Wazuh pour voir ce que la barrière arrête avant le SIEM",
    ],
    lesson:
      "Savoir reconnaître le bruit, c'est la moitié du métier d'analyste. Ce qui compte ici, ce n'est pas qu'on frappe à la porte, c'est de vérifier qu'aucune porte ne s'est ouverte.",
  },
  {
    slug: "ir-003-audit-cis",
    id: "IR-003",
    title: "Audit CIS Debian 13 : 50 % de conformité, et pourquoi ce chiffre ment un peu",
    date: "15 décembre 2026",
    severity: "moyenne",
    verdict: "Écarts de conformité : plan d'action",
    tags: ["Wazuh SCA", "CIS Benchmark", "Durcissement", "Gestion du risque"],
    summary:
      "À sa connexion, l'agent a passé le serveur au crible du référentiel CIS Debian 13 : 100 contrôles réussis, 99 échoués et 8 non applicables, soit 50 %. Une partie des échecs ne s'applique pas à mon architecture, une autre relève d'un risque accepté et documenté. Il reste une vraie liste de corrections, que je classe par priorité.",
    context:
      "Le CIS Benchmark est un référentiel de durcissement reconnu. Le module SCA de Wazuh le vérifie automatiquement. C'est un outil d'audit : son score est un point de départ, pas un verdict.",
    timeline: [
      { t: "05:11", e: "Connexion de l'agent, audit SCA lancé dans la foulée" },
      { t: "Résultat", e: "100 réussis (19008), 99 échoués (19007), 8 non applicables (19009)" },
      { t: "23:43", e: "Après le rôle cis : 131 réussis, 68 échoués, 8 non applicables, soit 65 % (+15 points)" },
      { t: "Déjà conforme", e: "Root interdit en SSH, pas de mot de passe vide, ciphers et MACs SSH, pare-feu nftables actif, aucun service inutile" },
    ],
    investigation: [
      {
        q: "Tous les échecs sont-ils de vrais problèmes ?",
        a: "Non. Le référentiel propose trois pare-feu au choix (ufw, nftables ou iptables) et vérifie les trois : j'utilise nftables, donc les contrôles ufw et iptables échouent mécaniquement. Ce ne sont pas des failles.",
      },
      {
        q: "Lesquels j'accepte en connaissance de cause ?",
        a: "Les partitions séparées pour /var, /home ou /tmp : un VPS à disque unique ne les a pas, et les recréer coûte plus que le gain. Les politiques de mot de passe (longueur, expiration, historique) : aucun compte ne se connecte par mot de passe, seule la clé est acceptée. Le mot de passe du chargeur de démarrage : seul l'hébergeur a accès à la console.",
      },
      {
        q: "Et le sudo sans mot de passe ?",
        a: "C'est un vrai écart (« users must provide password for privilege escalation »). Il est compensé par une clé SSH protégée par une phrase de passe et par la journalisation de chaque sudo dans Wazuh, mais je le garde comme risque à réduire.",
      },
      {
        q: "Qu'est-ce qui mérite d'être corrigé ?",
        a: "La journalisation d'audit : auditd tourne bien (l'alerte de IR-001 vient de son journal), mais le contrôle d'installation échoue et ses règles CIS (sudoers, modules du noyau, modification des utilisateurs) manquent. Ensuite, l'intégrité des fichiers avec AIDE, puis quelques réglages SSH (MaxStartups, DisableForwarding, bannière) et su réservé à un groupe.",
      },
    ],
    mitre: [
      { id: "M1028", name: "Operating System Configuration", note: "Mitigation ATT&CK couverte par le durcissement CIS" },
      { id: "M1047", name: "Audit", note: "Le point le plus faible aujourd'hui : auditd et ses règles" },
    ],
    actions: [
      "Fait (rôle cis d'infra-vps) : règles d'audit CIS, dont une règle dédiée à l'effacement de journaux (T1070.002)",
      "Fait : base d'intégrité AIDE et contrôle quotidien (dailyaidecheck)",
      "Fait : sudo journalisé dans /var/log/sudo.log, su réservé à un groupe vide, MaxStartups, DisableForwarding, bannières sans information système, cron en 700, /dev/shm en noexec",
      "Fait : risques acceptés documentés dans docs/cis-risques-acceptes.md du dépôt infra-vps",
      "Appliqué sur le serveur (0 échec) et audit relancé : 50 % → 65 %. Les 68 échecs restants sont surtout les risques acceptés et documentés",
    ],
    lesson:
      "Un score de conformité se lit ligne par ligne. Corriger aveuglément pour faire monter le chiffre peut casser un serveur ; ignorer le chiffre fait passer à côté de vrais trous. La bonne réponse : trier, accepter par écrit, corriger le reste.",
  },
  {
    slug: "ir-004-connexions-root",
    id: "IR-004",
    title: "Mon propre tableau de bord affiche « 4 intrusions » : enquête",
    date: "15 décembre 2026",
    severity: "info",
    verdict: "Faux positif : installation du serveur",
    tags: ["sshd", "journalctl", "T1078", "Empreinte de clé", "Tuning"],
    summary:
      "Le premier relevé du panneau « menaces » de ce site affiche 4 connexions réussies avec un compte autre que mon admin ou la CI. Je les retrouve dans le journal SSH : 4 connexions root, faites avec ma propre clé, depuis ma propre adresse, pendant l'installation du serveur, juste avant qu'Ansible ferme root. Verdict : faux positif, et l'occasion de corriger un mot trop alarmant.",
    context:
      "Le panneau compte chaque connexion SSH réussie sur 24 heures dont le compte n'est ni yusei (admin) ni deploy (CI). Sur ce serveur, root est interdit en SSH : une connexion root devrait donc être impossible aujourd'hui.",
    timeline: [
      { t: "01:23 → 01:50", e: "4 connexions root acceptées par clé, depuis mon adresse personnelle (serveur tout juste créé)" },
      { t: "01:54", e: "Première connexion de yusei, avec exactement la même clé : Ansible a créé l'admin, l'a testé, puis retiré les clés de root" },
      { t: "Ensuite", e: "Plus aucune connexion root ; uniquement yusei (moi) et deploy (runners GitHub, toujours la même clé ci-deploy)" },
      { t: "23:43", e: "Premier relevé du panneau : « 4 intrusions » affiché en rouge sur le site" },
      { t: "23:59", e: "Enquête dans journalctl, verdict, libellé corrigé en « connexions inattendues »" },
    ],
    investigation: [
      {
        q: "Quelles connexions sont comptées ?",
        a: "journalctl -u ssh --since -24h | grep Accepted. Quatre lignes « Accepted publickey for root », toutes entre 01:23 et 01:50, puis plus jamais.",
      },
      {
        q: "Est-ce bien moi ?",
        a: "Oui, deux preuves indépendantes. L'adresse source est mon adresse personnelle, celle de toutes mes connexions yusei. Et l'empreinte de la clé (SHA256:RRgN…) est identique à celle de mes connexions yusei : c'est ma clé, protégée par une phrase de passe.",
      },
      {
        q: "Pourquoi root se connectait-il ?",
        a: "C'est le bootstrap : sur un VPS neuf, seul root existe. Le premier passage Ansible se fait en root, crée l'admin, teste qu'il fonctionne, puis retire les clés de root. La dernière connexion root (01:50) précède de 4 minutes la première connexion yusei (01:54).",
      },
      {
        q: "Et les connexions deploy depuis des adresses toutes différentes ?",
        a: "Ce sont les runners hébergés de GitHub Actions, dont l'adresse change à chaque run. Ce qui ne change pas, c'est l'empreinte de la clé ci-deploy, et la commande forcée : cette clé ne sait que lancer deploy-site.",
      },
      {
        q: "root peut-il encore entrer ?",
        a: "Non : PermitRootLogin no, aucune clé autorisée pour root, et la CI d'infra-vps tente une connexion root à chaque push pour prouver qu'elle échoue.",
      },
    ],
    mitre: [{ id: "T1078", name: "Valid Accounts", note: "Connexion avec un compte légitime : écartée, c'était l'administrateur" }],
    actions: [
      "Libellé « intrusions » en rouge remplacé par « connexions inattendues » en orange : une alerte est à analyser, pas un incident confirmé",
      "Aucune action sur le serveur : root est déjà fermé, et le compteur retombe à 0 quand ces connexions sortent de la fenêtre de 24 heures",
      "Piste : publier aussi l'heure de la dernière connexion inattendue, pour qu'un visiteur voie tout de suite qu'elle est ancienne",
    ],
    lesson:
      "Un tableau de bord est un détecteur comme un autre : il peut se tromper, et ses mots comptent. On vérifie la source (adresse, empreinte de clé, chronologie) avant de conclure, et on choisit un vocabulaire qui ne crie pas à l'incident avant l'enquête.",
  },
  {
    slug: "ir-005-scan-reseau-homelab",
    id: "IR-005",
    title: "Scénario S1 : je scanne ma propre victime, que voit mon SOC ?",
    date: "16 décembre 2026",
    severity: "moyenne",
    verdict: "Exercice : angle mort trouvé puis comblé",
    tags: ["Homelab", "Purple team", "nmap", "T1046", "wazuh-logtest", "Règle maison"],
    summary:
      "Premier scénario d'attaque de mon homelab : depuis une machine Kali, je scanne un serveur web volontairement vulnérable (DVWA), isolé derrière le pare-feu Proxmox et surveillé par Wazuh. Le scan réussit en 11 secondes. Côté défense, Wazuh ne remonte que 4 alertes isolées de niveau 5, et rien du tout pour SSH. J'écris deux règles de détection, je rejoue l'attaque : cette fois, une alerte de niveau 10 nomme le scanner.",
    context:
      "Avant d'attaquer, un adversaire fait l'inventaire : quelles portes sont ouvertes, quels logiciels tournent derrière, dans quelle version. MITRE ATT&CK appelle ça T1046 (Network Service Discovery). C'est souvent la première trace visible d'une attaque, donc un bon endroit pour la repérer tôt. Le lab : un attaquant Kali sur mon réseau, une victime DVWA dans une zone isolée qui ne peut parler qu'à l'attaquant et au SIEM, et rien d'autre.",
    timeline: [
      { t: "00:49:09", e: "Kali lance nmap -sS -sV sur les 1 000 ports les plus courants de la victime" },
      { t: "00:49:13", e: "SSH note « Connection closed » : nmap a lu la bannière d'OpenSSH puis raccroché" },
      { t: "00:49:19", e: "Scan terminé : 2 ports ouverts (SSH OpenSSH 10.0, HTTP Apache 2.4.72), versions identifiées" },
      { t: "00:49:21", e: "Wazuh : 4 alertes 31101 « Web server 400 error code », niveau 5, sans lien entre elles" },
      { t: "00:52", e: "Analyse : journaux Apache lus deux fois (erreur de configuration corrigée), SSH classé niveau 0" },
      { t: "00:55", e: "Règles 100110 et 100111 ajoutées sur le manager" },
      { t: "00:56:33", e: "Attaque rejouée : 100111 signale la sonde SSH (niveau 3)" },
      { t: "00:56:39", e: "100110 se déclenche : « Scan web probable : rafale d'erreurs 4xx depuis [IP de Kali] », niveau 10" },
    ],
    investigation: [
      {
        q: "Qu'est-ce que Wazuh a vu au premier passage ?",
        a: "Seulement la phase de détection de versions (-sV) : nmap envoie à Apache des requêtes volontairement bizarres pour deviner sa version, Apache répond 400, et chaque réponse donne une alerte 31101 de niveau 5. Quatre alertes moyennes et isolées : dans un vrai SOC, elles passent inaperçues.",
      },
      {
        q: "Pourquoi rien sur le scan de ports lui-même ?",
        a: "Un scan SYN frappe à 1 000 portes sans jamais entrer : aucun service ne l'écrit dans un journal. Un SIEM qui lit des journaux ne peut pas le voir. Il faudrait une sonde réseau (Suricata ou Zeek) : c'est noté comme limite.",
      },
      {
        q: "Et SSH ? Ma première hypothèse était fausse",
        a: "La ligne était bien dans le journal (sshd-session : Connection closed by [IP de Kali]). J'ai d'abord pensé qu'OpenSSH 10, qui écrit sous le nouveau nom sshd-session, n'était pas reconnu par Wazuh. wazuh-logtest m'a donné tort : la ligne est décodée, l'IP extraite, puis classée par la règle 5722 au niveau 0, c'est-à-dire « normal, ne rien afficher ». Ce n'était pas un bug, mais un réglage.",
      },
      {
        q: "Les 4 alertes étaient-elles vraiment 4 requêtes ?",
        a: "Pas sûr : en relisant la configuration de l'agent, j'ai trouvé les journaux Apache déclarés deux fois (une fois automatiquement à l'installation, une fois par moi). Chaque ligne était donc envoyée en double. J'ai retiré le doublon avant de rejouer l'attaque, pour mesurer sur des données propres.",
      },
      {
        q: "Comment détecter le scan sans noyer l'analyste ?",
        a: "En corrélant plutôt qu'en montant le niveau de chaque événement. 100110 : au moins 4 erreurs web de la même IP en 30 secondes, c'est un scanner, pas un visiteur perdu, donc niveau 10. 100111 : une connexion SSH fermée sans authentification passe de 0 à 3, visible comme indice mais sans bruit. Au second passage, nmap a provoqué exactement 4 erreurs : la règle a sonné, mais avec zéro marge.",
      },
    ],
    mitre: [
      { id: "T1046", name: "Network Service Discovery", note: "Scan de ports et de versions : détecté sur la partie applicative après réglage" },
    ],
    actions: [
      "Fait : règle 100110 (corrélation, niveau 10) et 100111 (sonde SSH, niveau 3) sur le manager, vérifiées en rejouant l'attaque",
      "Fait : doublon de collecte Apache supprimé dans la configuration de l'agent",
      "Fait : horloge de Kali passée à l'heure de Paris pour aligner la chronologie avec le SIEM",
      "Limite assumée : un scan lent ou limité aux ports (sans -sV) reste invisible ; seuil de 4 erreurs atteint tout juste",
      "Piste : sonde réseau Suricata sur le pont des victimes, puis une règle qui relie 100111 et 100110 de la même IP",
    ],
    lesson:
      "Un SIEM ne voit que ce qu'on lui fait lire, et classe beaucoup de choses en « normal ». Rejouer une attaque contre soi-même est la seule façon de savoir ce qu'on rate vraiment. Et une hypothèse se teste (wazuh-logtest) avant d'être écrite dans un rapport.",
  },
  {
    slug: "ir-006-force-brute-ssh-homelab",
    id: "IR-006",
    title: "Scénario S2 : force brute SSH, de la tentative à la compromission",
    date: "16 décembre 2026",
    severity: "élevée",
    verdict: "Exercice : chaîne d'attaque complète détectée",
    tags: ["Homelab", "Purple team", "hydra", "T1110.001", "Corrélation", "Règle maison"],
    summary:
      "Deuxième scénario : depuis Kali, j'attaque en force brute le compte faible « stagiaire » de la victime DVWA, et je réussis. L'attaque la plus banale d'Internet, mais la détection révèle un piège subtil : mon alerte de compromission dépendait d'une autre alerte qui se terminait trop tard. Je corrige l'ordre des dépendances et j'obtiens la chaîne complète : force brute (niveau 10) puis compromission confirmée (niveau 12).",
    context:
      "La force brute consiste à essayer un mot de passe après l'autre jusqu'à tomber juste. MITRE la classe en T1110.001 (Password Guessing). Je l'ai déjà vue en vrai sur mon serveur de production (IR-002), où elle échoue toujours. Ici, je crée exprès une victime au mot de passe faible pour observer ce qui se passe quand l'attaque réussit, et pour vérifier que mon SOC sait relier l'échec répété à la prise de contrôle.",
    timeline: [
      { t: "01:07:56", e: "Kali lance hydra contre stagiaire@victime, 6 mots de passe (5 faux + le vrai)" },
      { t: "01:08:01", e: "hydra trouve le mot de passe. Wazuh : rafale d'échecs (5760, 5503, 5557), tous niveau 5 et isolés" },
      { t: "01:10", e: "Constat : l'alerte intégrée de force brute (5712) exige 8 échecs, hydra n'en a fait que 6. Rien ne sonne" },
      { t: "01:11", e: "Règles 100112 (force brute, 5 échecs / 60 s) et 100113 (compromission) ajoutées, attaque rejouée" },
      { t: "01:11:27 → 01:11:29", e: "100112 sonne (niveau 10), mais 100113 non : le succès (01:11:27) précède de 2 s l'alerte 100112 (01:11:29)" },
      { t: "01:13", e: "100113 corrigée : elle s'appuie sur les échecs bruts (5760), pas sur 100112. Attaque rejouée" },
      { t: "01:13:53", e: "100113 sonne : « COMPROMISSION : connexion réussie après force brute », niveau 12" },
    ],
    investigation: [
      {
        q: "Pourquoi l'alerte intégrée n'a-t-elle rien dit ?",
        a: "La règle 5712 (force brute SSH) de Wazuh attend 8 échecs rapprochés de la même source. Mon test n'en a produit que 6. Comme pour le scan au scénario S1, la détection livrée de base rate une attaque de petite taille : c'est pour ça qu'on écrit des règles adaptées à son contexte.",
      },
      {
        q: "Comment détecter sans attendre 8 échecs ?",
        a: "Règle 100112 : 5 échecs (5760) de la même IP en 60 secondes = force brute, niveau 10. Un seuil plus bas repère l'attaque plus tôt, au prix d'un risque de faux positif un peu plus élevé, à surveiller.",
      },
      {
        q: "Pourquoi l'alerte de compromission a-t-elle d'abord échoué ?",
        a: "C'est l'enseignement du jour. J'avais fait dépendre 100113 (compromission) de 100112 (force brute). Mais hydra réussit au dernier essai : la connexion réussie (5715) est enregistrée 2 secondes AVANT que la corrélation 100112 ne se termine. Au moment du succès, le parent attendu n'existait pas encore, donc rien ne se déclenchait.",
      },
      {
        q: "Quelle est la correction ?",
        a: "Faire dépendre 100113 des événements bruts, pas d'une autre corrélation. Nouvelle version : « une connexion réussie (5715) alors qu'il y a eu au moins 5 échecs (5760) de la même IP dans les 2 dernières minutes ». Les échecs arrivent toujours avant le succès : l'ordre joue désormais en ma faveur, et l'alerte sonne de façon fiable au niveau 12.",
      },
      {
        q: "Qu'est-ce qui rend l'alerte 100113 précieuse ?",
        a: "Elle ne signale pas une tentative, mais un succès : l'attaquant est entré. C'est le genre d'alerte qui doit réveiller un analyste la nuit, alors que mille échecs par jour ne méritent qu'un tableau de bord. Distinguer le bruit de l'incident réel, c'est tout le métier.",
      },
    ],
    mitre: [
      { id: "T1110.001", name: "Password Guessing", note: "Force brute puis connexion réussie : chaîne détectée de bout en bout" },
    ],
    actions: [
      "Fait : règle 100112 (5 échecs / 60 s, niveau 10) et 100113 (succès après force brute, niveau 12), vérifiées en rejouant l'attaque",
      "Corrigé : 100113 s'appuie sur les événements bruts (5760) et non sur la corrélation 100112, à cause de l'ordre d'arrivée des événements",
      "Durcissement possible côté victime (hors exercice) : fail2ban, clé SSH obligatoire, mot de passe fort, port filtré, comme sur mon serveur de production",
      "Piste : ajouter une réponse active (bannissement automatique de l'IP au niveau 10) pour passer de la détection à la réaction",
    ],
    lesson:
      "Une règle de corrélation dépend du moment où chaque alerte se termine, pas seulement de leur logique. Quand une attaque réussit à son dernier coup, le succès peut précéder l'alerte censée l'expliquer. On s'appuie sur les faits bruts, et on vérifie toujours en rejouant.",
  },
  {
    slug: "ir-007-web-shell-homelab",
    id: "IR-007",
    title: "Scénario S3 : un web shell, l'attaque réussie qui ne fait aucun bruit",
    date: "16 décembre 2026",
    severity: "élevée",
    verdict: "Exercice : angle mort critique comblé",
    tags: ["Homelab", "Purple team", "Web shell", "T1505.003", "pcre2", "Règle maison"],
    summary:
      "Troisième scénario : depuis Kali, j'exploite un formulaire d'upload mal protégé de DVWA pour déposer une porte dérobée PHP, puis j'exécute des commandes sur la victime à distance. L'attaque réussit et, côté défense, Wazuh ne dit strictement rien : chaque appel renvoie « 200 OK ». C'est l'angle mort le plus dangereux, car l'attaque aboutie est plus discrète qu'un scan raté. J'écris une règle, me heurte à deux pièges du moteur de Wazuh, puis j'obtiens une alerte de niveau 12.",
    context:
      "Un web shell est un petit script déposé sur un serveur web, qui exécute les commandes que l'attaquant lui envoie dans l'URL. MITRE le classe en T1505.003 (Server Software Component : Web Shell), dans la catégorie Persistance : une fois posé, il offre un accès durable. Ici, DVWA accepte n'importe quel fichier quand sa sécurité est sur « low » ; j'y dépose un script d'une ligne.",
    timeline: [
      { t: "01:34:14", e: "Dépôt de shell.php via le formulaire File Upload de DVWA (sécurité low). Message : « successfully uploaded »" },
      { t: "01:34:19", e: "Exécution à distance : id → www-data, whoami → www-data, cat /etc/passwd → liste des comptes. L'attaque réussit" },
      { t: "01:38", e: "Côté Wazuh : aucune alerte sur le web shell. Les requêtes « 200 OK » passent sous le radar" },
      { t: "01:41", e: "wazuh-logtest confirme : le champ url est bien décodé, mais la requête tombe sur la règle 31100 (niveau 0, muette)" },
      { t: "01:42 → 01:44", e: "Règle 100120 ajoutée : premier essai raté (OS_Regex \\S non supporté), deuxième raté (le champ url utilise OS_Match), corrigé avec pcre2" },
      { t: "01:45:07", e: "Attaque rejouée : alerte 100120 « Web shell : exécution d'un PHP dans un dossier d'upload », niveau 12" },
    ],
    investigation: [
      {
        q: "Pourquoi l'attaque réussie ne déclenche-t-elle rien ?",
        a: "Parce qu'elle a l'air normale. Appeler une page qui existe renvoie « 200 OK », et un serveur ne s'alarme pas de fonctionner. Wazuh classe ça en règle 31100, niveau 0 : enregistré mais pas affiché. C'est le paradoxe du web shell : le scan raté fait du bruit (erreurs 4xx), l'exécution réussie n'en fait aucun.",
      },
      {
        q: "Quelle est la bonne logique de détection ?",
        a: "Le dossier uploads/ ne devrait contenir que des images. Un fichier .php qui s'exécute dedans n'a aucune raison légitime d'exister : c'est forcément une porte dérobée. Ma règle 100120 repère donc toute requête vers un .php situé dans un dossier d'upload, quel que soit le code de réponse.",
      },
      {
        q: "Premier échec : pourquoi \\S n'a-t-il pas marché ?",
        a: "J'avais écrit uploads/\\S+.php en pensant au regex classique. Mais le moteur de Wazuh (OS_Regex) ne gère pas \\S (tout sauf un espace) de la même façon. L'expression ne matchait jamais. wazuh-logtest me l'a montré : la règle restait sur 31100.",
      },
      {
        q: "Deuxième échec : pourquoi \\w n'a pas suffi ?",
        a: "Le vrai piège. Dans une règle Wazuh, le champ url n'utilise pas OS_Regex par défaut, mais OS_Match, un moteur plus simple qui ne comprend ni \\w ni +. Il cherchait littéralement la chaîne « uploads/\\w+.php », absente. La solution : forcer un vrai moteur d'expressions avec l'attribut type=\"pcre2\", puis écrire uploads/.+\\.php.",
      },
      {
        q: "Comment ai-je validé sans attaquer à chaque essai ?",
        a: "Avec wazuh-logtest : je lui donne une ligne d'accès type et je lis la règle qui sort. J'ai pu corriger mon expression deux fois en quelques secondes, sans rejouer l'upload. Puis une seule attaque réelle a confirmé l'alerte 100120 de niveau 12.",
      },
    ],
    mitre: [
      { id: "T1505.003", name: "Web Shell", note: "Dépôt et exécution d'une porte dérobée PHP : détecté après réglage" },
    ],
    actions: [
      "Fait : règle 100120 (requête vers un .php dans un dossier d'upload, pcre2, niveau 12), vérifiée avec logtest puis en rejouant l'attaque",
      "Correction côté victime (hors exercice) : interdire l'exécution de PHP dans uploads/ côté serveur web, et valider le type réel des fichiers envoyés",
      "Piste : surveiller aussi l'apparition d'un nouveau fichier .php via la surveillance d'intégrité (FIM) sur le dossier uploads/, pour détecter le dépôt même sans exécution",
      "Piste : étendre la règle aux autres extensions exécutables (.phtml, .php5) et aux doubles extensions (shell.php.png)",
    ],
    lesson:
      "Les attaques réussies sont souvent les plus silencieuses : un détecteur réglé sur les erreurs rate ce qui marche. Et chaque moteur d'expressions a ses règles : ce qui est vrai en regex classique peut être faux dans Wazuh. On teste toujours son expression avant de lui faire confiance.",
  },
  {
    slug: "ir-008-injection-sql-homelab",
    id: "IR-008",
    title: "Scénario S4 : injection SQL, cette fois Wazuh voit l'attaque tout seul",
    date: "16 décembre 2026",
    severity: "élevée",
    verdict: "Exercice : détecté nativement, puis priorisé",
    tags: ["Homelab", "Purple team", "Injection SQL", "T1190", "Règles natives", "Tuning"],
    summary:
      "Quatrième scénario : depuis Kali, j'injecte du SQL dans un champ de DVWA pour forcer la base à me livrer des données. Contraste net avec les scénarios précédents : cette fois, les règles livrées avec Wazuh détectent l'attaque toutes seules, et signalent même qu'elle a réussi (code 200). Le seul défaut : un niveau 6, trop discret pour un vol de mots de passe. J'ajoute une règle qui fait monter une attaque web réussie au niveau 10.",
    context:
      "Une injection SQL glisse du code dans une requête à la base de données via un champ mal filtré. MITRE la range en T1190 (Exploit Public-Facing Application). Sur mon site de production, cette technique est prévenue en amont (site statique sans base, CSP stricte, test ZAP à chaque déploiement). Ici, j'attaque volontairement une application vulnérable pour observer la détection, pas la prévention.",
    timeline: [
      { t: "20:21:13", e: "Deux injections depuis Kali : 1' OR '1'='1 (contournement) et UNION SELECT user,password FROM users (vol de données). Code 200" },
      { t: "20:21:15", e: "Wazuh détecte seul : règle native 31106 « A web attack returned code 200 (success) », niveau 6" },
      { t: "20:24", e: "Constat : la signature est reconnue, mais le niveau 6 est trop bas pour une attaque qui réussit à voler des données" },
      { t: "20:25", e: "Règle 100130 ajoutée : une attaque web réussie (31106) est remontée au niveau 10" },
      { t: "20:26:37", e: "Injection rejouée : 31106 (niveau 6) puis 100130 « Attaque web réussie : injection SQL probable », niveau 10" },
    ],
    investigation: [
      {
        q: "Pourquoi Wazuh détecte-t-il seul cette fois ?",
        a: "Parce que les injections SQL ont des signatures très connues (apostrophes, UNION SELECT, OR 1=1…). Wazuh est livré avec des règles web qui les repèrent dans l'URL. Mon web shell d'hier, lui, ressemblait à une requête normale : aucune signature, donc aucune détection native. C'est la différence entre une attaque bruyante et une attaque furtive.",
      },
      {
        q: "Que signifie exactement la règle 31106 ?",
        a: "C'est une règle de corrélation native : une signature d'attaque web (injection, XSS…) suivie d'une réponse « 200 OK ». Autrement dit, l'attaque n'a pas seulement été tentée, elle a abouti. C'est une information précieuse : une tentative bloquée (403/404) est moins urgente qu'une attaque qui renvoie des données.",
      },
      {
        q: "Pourquoi ajouter une règle si Wazuh détecte déjà ?",
        a: "Parce que détecter ne suffit pas : il faut prioriser. Un niveau 6 se noie dans le tableau de bord. Une injection SQL qui réussit doit sauter aux yeux. Comme pour mes autres scénarios, je traite le succès d'une attaque comme un événement à part : la règle 100130 le remonte au niveau 10.",
      },
      {
        q: "Est-ce la même logique que pour la force brute ?",
        a: "Oui, c'est un fil conducteur de mes règles maison : distinguer la tentative du succès. SSH réussi après force brute (niveau 12), web shell exécuté (niveau 12), injection SQL aboutie (niveau 10). Un SOC noyé sous les tentatives doit garder ses alertes fortes pour ce qui a vraiment fonctionné.",
      },
    ],
    mitre: [
      { id: "T1190", name: "Exploit Public-Facing Application", note: "Injection SQL : détectée nativement, priorité relevée ; prévenue en production" },
    ],
    actions: [
      "Fait : règle 100130 (attaque web réussie → niveau 10), vérifiée en rejouant l'injection",
      "Constat positif : les règles natives de Wazuh couvrent les signatures web connues (SQLi, XSS), contrairement au web shell qui exige une règle sur mesure",
      "Correction côté victime (hors exercice) : requêtes préparées (paramétrées), compte de base aux droits minimaux, pare-feu applicatif (WAF)",
      "Piste : corréler une injection réussie (100130) avec un pic de volume de réponse, signe d'une extraction massive de données",
    ],
    lesson:
      "Toutes les attaques ne sont pas égales devant la détection : les plus connues sont attrapées d'office, les plus furtives demandent des règles sur mesure. Et détecter n'est que la moitié du travail : encore faut-il prioriser pour que l'alerte qui compte ne se noie pas.",
  },
  {
    slug: "ir-009-xss-homelab",
    id: "IR-009",
    title: "Scénario S5 : XSS, et une règle qui couvre déjà toute une famille d'attaques",
    date: "16 décembre 2026",
    severity: "moyenne",
    verdict: "Exercice : couvert par une règle existante",
    tags: ["Homelab", "Purple team", "XSS", "T1059.007", "Réutilisation", "Tuning"],
    summary:
      "Cinquième scénario : j'injecte du code côté navigateur (XSS) dans DVWA, dont une variante qui vole le cookie de session d'une victime. Belle surprise côté défense : la règle maison écrite pour l'injection SQL (100130) a attrapé le XSS sans rien changer. La signature est différente, mais la logique est la même : une attaque web qui réussit. J'en profite pour corriger le libellé de la règle, trop centré sur le SQL.",
    context:
      "Le Cross-Site Scripting (XSS) injecte du code qui s'exécutera dans le navigateur d'une autre personne : vol de session, actions à sa place, redirection. MITRE le rattache à T1059.007 (Command and Scripting Interpreter : JavaScript). Comme l'injection SQL, c'est une attaque sur une application exposée, avec une signature reconnaissable (une balise de script dans l'URL).",
    timeline: [
      { t: "20:44:17", e: "Deux XSS depuis Kali : un simple (alert) et un vol de cookie qui renvoie la session vers l'attaquant. Code 200" },
      { t: "20:44:17 → 20:44:19", e: "Wazuh : signature XSS reconnue (31105), attaque réussie (31106), puis ma règle 100130 au niveau 10, deux fois" },
      { t: "20:50", e: "Constat : 100130 a fonctionné, mais son libellé dit « injection SQL » alors qu'il s'agit d'un XSS. À corriger" },
      { t: "20:52", e: "Libellé de 100130 élargi : « attaque web réussie (injection SQL ou XSS) », pour coller à tout ce que la règle couvre" },
    ],
    investigation: [
      {
        q: "Pourquoi n'ai-je pas eu à écrire une nouvelle règle ?",
        a: "Parce que ma règle 100130 ne vise pas une attaque précise, mais un résultat : une attaque web (quelle qu'elle soit) qui renvoie « 200 OK ». Wazuh reconnaît nativement les signatures SQLi et XSS (règles 31103 et 31105) et les regroupe quand elles réussissent (31106). Ma règle s'appuie sur ce regroupement : elle couvre donc d'un coup toute la famille des injections web connues.",
      },
      {
        q: "Qu'est-ce que ça m'apprend sur la conception de règles ?",
        a: "Qu'une bonne règle vise un comportement, pas une signature. Si j'avais écrit « détecter UNION SELECT », il m'aurait fallu une règle par attaque. En visant « une attaque web qui aboutit », une seule règle couvre SQLi, XSS et les prochaines. Moins de règles, moins d'angles morts, moins d'entretien.",
      },
      {
        q: "Le vol de cookie a-t-il vraiment fonctionné ?",
        a: "Dans ce test, non : j'étais à la fois l'attaquant et la victime, et aucun navigateur tiers n'a chargé la page piégée. Mais la détection ne dépend pas de ça : Wazuh voit l'injection dès qu'elle est servie. C'est l'intérêt de surveiller le serveur plutôt que d'attendre qu'une victime tombe dans le piège.",
      },
      {
        q: "Qu'ai-je corrigé ?",
        a: "Uniquement le texte de l'alerte. La règle attrapait bien le XSS, mais affichait « injection SQL probable », ce qui aurait trompé un analyste. Je l'ai élargi en « attaque web réussie (injection SQL ou XSS) ». Une alerte doit décrire ce qu'elle voit, sans sur-interpréter.",
      },
    ],
    mitre: [
      { id: "T1059.007", name: "JavaScript", note: "XSS réfléchi, dont un vol de cookie : détecté par la règle web réussie 100130" },
    ],
    actions: [
      "Constat : le XSS est couvert par la règle 100130 existante, sans modification de logique",
      "Fait : libellé de 100130 élargi (« injection SQL ou XSS ») pour décrire fidèlement ce que la règle détecte",
      "Correction côté victime (hors exercice) : échapper les sorties, en-tête Content-Security-Policy, cookie de session en HttpOnly (illisible par le script)",
      "Piste : règle dédiée au XSS stocké (persistant), plus grave car il frappe chaque visiteur sans nouvelle action de l'attaquant",
    ],
    lesson:
      "Les meilleures règles visent un comportement, pas une signature : « une attaque web qui réussit » couvre d'un coup une famille entière, là où une règle par payload multiplie le travail et les trous. Et une alerte ne doit annoncer que ce qu'elle a vraiment vu.",
  },
  {
    slug: "ir-010-inclusion-fichier-homelab",
    id: "IR-010",
    title: "Scénario S6 : traversée de répertoire, et une alerte qui mentait sur elle-même",
    date: "16 décembre 2026",
    severity: "moyenne",
    verdict: "Exercice : détecté, puis libellé rendu honnête",
    tags: ["Homelab", "Purple team", "LFI", "Traversée de répertoire", "T1083", "Tuning"],
    summary:
      "Sixième et dernier scénario web : je force DVWA à lire des fichiers système via son paramètre page (../../etc/passwd). L'attaque est détectée par les règles natives, et remontée au niveau 10 par ma règle maison. Mais l'alerte affiche « injection SQL ou XSS » alors qu'il s'agit d'une inclusion de fichier : ma règle était trop bavarde. Je corrige son libellé pour qu'elle ne décrive que ce qu'elle sait vraiment.",
    context:
      "L'inclusion de fichier locale (LFI) et la traversée de répertoire exploitent un paramètre qui désigne un fichier. En écrivant ../../../../etc/passwd, l'attaquant remonte l'arborescence et lit des fichiers hors du site : comptes, configuration, journaux, parfois des secrets. MITRE la classe en T1083 (File and Directory Discovery). La signature ../ est connue, donc détectable.",
    timeline: [
      { t: "20:55:00", e: "Trois tentatives depuis Kali : chemin absolu /etc/passwd, traversée ../../etc/passwd, et contournement ....//....// . Code 200" },
      { t: "20:55:01", e: "Wazuh détecte : signature d'attaque web réussie (31106), remontée au niveau 10 par ma règle 100130" },
      { t: "20:56", e: "Problème repéré : l'alerte dit « injection SQL ou XSS » alors que c'est une inclusion de fichier. Le libellé est faux" },
      { t: "20:58", e: "Libellé de 100130 rendu générique : « Attaque web réussie (code 200) », sans deviner le type" },
    ],
    investigation: [
      {
        q: "L'attaque a-t-elle été détectée ?",
        a: "Oui. Les trois tentatives contenaient des signatures connues (/etc/passwd, ../) que les règles web natives de Wazuh repèrent. La corrélation « attaque web réussie » (31106) s'est déclenchée, et ma règle 100130 l'a remontée au niveau 10, comme pour le SQL et le XSS. La partie détection fonctionne.",
      },
      {
        q: "Alors quel était le problème ?",
        a: "Le texte de l'alerte. Ma règle 100130 s'appuie sur 31106, qui regroupe TOUTES les attaques web réussies : injection SQL, XSS, mais aussi traversée de répertoire. J'avais écrit un libellé « injection SQL ou XSS » en pensant n'avoir que ces deux cas. La traversée a révélé mon erreur : l'alerte annonçait le mauvais type d'attaque.",
      },
      {
        q: "Pourquoi est-ce grave pour un analyste ?",
        a: "Parce qu'une alerte est lue sous pression. Si elle dit « injection SQL » alors que c'est une lecture de fichiers système, l'analyste part sur la mauvaise piste, cherche dans la base au lieu des fichiers, et perd du temps. Une alerte doit être fiable, même quand elle est imprécise : mieux vaut « attaque web réussie » (vrai mais vague) que « injection SQL » (précis mais faux).",
      },
      {
        q: "Quelle est la correction ?",
        a: "Rendre le libellé générique : « Attaque web réussie (code 200) ». Le type exact reste disponible dans l'événement brut et dans la règle native qui a matché. La règle de corrélation dit ce qu'elle sait (une attaque web a abouti), sans sur-interpréter la signature.",
      },
    ],
    mitre: [
      { id: "T1083", name: "File and Directory Discovery", note: "Traversée de répertoire vers /etc/passwd : détectée par la règle web réussie 100130" },
    ],
    actions: [
      "Constat : l'inclusion de fichier est couverte par les règles natives + ma règle 100130, sans nouvelle logique",
      "Fait : libellé de 100130 rendu générique (« Attaque web réussie (code 200) »), fidèle aux trois types détectés (SQLi, XSS, traversée)",
      "Correction côté victime (hors exercice) : n'autoriser qu'une liste blanche de pages, interdire les ../, désactiver l'inclusion de fichiers distants",
      "Bilan web : six scénarios (scan, force brute, web shell, SQLi, XSS, traversée), cinq règles maison et une détection native validée",
    ],
    lesson:
      "Une alerte vague mais vraie vaut mieux qu'une alerte précise mais fausse : la seconde envoie l'analyste sur une fausse piste. Quand une règle se déclenche sur une famille d'attaques, son message doit rester au niveau de ce qu'elle sait vraiment.",
  },
  {
    slug: "ir-011-powershell-encode-homelab",
    id: "IR-011",
    title: "Scénario Windows : PowerShell encodé, et un capteur qui change tout",
    date: "16 décembre 2026",
    severity: "moyenne",
    verdict: "Exercice : détecté nativement (niveau 12)",
    tags: ["Homelab", "Purple team", "Windows", "Sysmon", "PowerShell", "T1059.001"],
    summary:
      "Premier scénario côté Windows. Je monte une victime Windows 10 dans la zone isolée, instrumentée avec Sysmon et l'agent Wazuh, puis je lance une commande PowerShell encodée en Base64 — la technique que les attaquants utilisent pour cacher ce qu'ils font. Surprise par rapport au web : ici, pas besoin d'écrire une règle. Grâce à Sysmon, qui capture la ligne de commande complète, le SIEM lève tout seul une alerte rouge (niveau 12), correctement étiquetée T1059.001.",
    context:
      "PowerShell est l'outil d'administration de Windows, et donc l'outil préféré des attaquants une fois entrés : il est partout, signé par Microsoft, et puissant. Pour cacher leurs intentions, ils passent le code en Base64 avec l'option -EncodedCommand : au lieu de lire « télécharge et exécute ce malware », on ne voit qu'un long charabia. MITRE classe cette technique en T1059.001 (Execution : PowerShell). Le problème défensif : sans capteur fin, Windows ne journalise pas la ligne de commande, et l'attaque est invisible.",
    timeline: [
      { t: "22:22", e: "Victime Windows 10 instrumentée : Sysmon (config SwiftOnSecurity) installé, agent Wazuh actif et remontant au SIEM" },
      { t: "22:25:40", e: "Sur la victime : powershell.exe -NoProfile -ExecutionPolicy Bypass -EncodedCommand <Base64>. La commande décodée est bénigne (un simple affichage), mais la signature est celle d'une vraie attaque" },
      { t: "22:25:42", e: "Wazuh : règle 92057 niveau 12, « powershell a exécuté une commande encodée en Base64 », étiquetée T1059.001 (469 événements remontés sur la fenêtre)" },
      { t: "22:25:42", e: "Autre alerte, 92213 niveau 15 « exécutable déposé dans un dossier utilisé par les malwares » : déclenchée par mes propres téléchargements d'outils (msi/exe) dans Downloads — à trier" },
    ],
    investigation: [
      {
        q: "Pourquoi l'attaque est-elle détectée sans règle maison, contrairement au web ?",
        a: "À cause du capteur. Sur le web, Wazuh ne voyait que les journaux d'Apache, pauvres : un scan ou un web shell y laissaient peu de traces, d'où mes règles maison. Côté Windows, j'ai installé Sysmon, qui enregistre chaque création de processus AVEC sa ligne de commande complète. Wazuh reçoit donc « powershell.exe lancé avec -EncodedCommand <Base64> », et son jeu de règles Windows (très riche) reconnaît immédiatement le motif. La détection ne dépend pas de la règle, mais de la qualité de ce qu'on observe.",
      },
      {
        q: "Qu'est-ce que Sysmon apporte, concrètement ?",
        a: "Sysmon (System Monitor, de Microsoft) est un capteur qu'on ajoute à Windows. Là où Windows seul dit à peine « un processus a démarré », Sysmon détaille : quel programme, quelle ligne de commande, quel processus parent, quel utilisateur, quel hash du fichier. C'est la différence entre une caméra de surveillance éteinte et allumée. Ici, c'est lui qui a capté le -EncodedCommand (événement Sysmon ID 1, création de processus).",
      },
      {
        q: "Et l'alerte de niveau 15, encore plus grave ?",
        a: "La règle 92213 (« exécutable déposé dans un dossier souvent utilisé par les malwares ») s'est déclenchée sur les fichiers que je venais de télécharger pour monter le labo : les installeurs Wazuh et Sysmon, dans Downloads. C'est un faux positif de contexte : le comportement (un .exe/.msi dans Downloads) est le même qu'un vrai dépôt malveillant, seul le contexte diffère. Savoir faire ce tri — « est-ce mon installation ou un attaquant ? » — est précisément le métier de l'analyste.",
      },
      {
        q: "Comment renforcerais-je la détection et la prévention ?",
        a: "Détection : activer la journalisation « Script Block Logging » de PowerShell, qui enregistre le code réellement exécuté (même décodé), et surveiller spécifiquement -EncodedCommand / -enc. Prévention côté machine : Constrained Language Mode pour brider PowerShell, et AppLocker ou WDAC pour n'autoriser que les programmes connus. On réduit à la fois la visibilité de l'attaquant et sa marge de manœuvre.",
      },
    ],
    mitre: [
      { id: "T1059.001", name: "PowerShell", note: "Commande PowerShell encodée en Base64 sur la victime Windows ; Sysmon capture la ligne de commande, détection native 92057 (niveau 12)" },
    ],
    actions: [
      "Fait : victime Windows 10 montée dans la zone isolée, instrumentée avec Sysmon (config SwiftOnSecurity) et l'agent Wazuh (actif au SIEM)",
      "Constat : le PowerShell encodé est détecté nativement (règle 92057, niveau 12, T1059.001) — la richesse du capteur rend la règle maison inutile ici",
      "Triage : l'alerte 92213 (niveau 15) venait de mes propres téléchargements d'outils dans Downloads, pas d'un attaquant — faux positif de contexte identifié",
      "Durcissement côté victime (hors exercice) : Script Block Logging activé, surveillance de -EncodedCommand, Constrained Language Mode, AppLocker/WDAC",
    ],
    lesson:
      "La qualité d'une détection dépend d'abord de la qualité du capteur. La même attaque, invisible dans des journaux pauvres, devient une alerte rouge dès qu'un bon capteur (Sysmon) observe la ligne de commande — sans écrire une seule règle. Le travail de l'analyste se déplace alors vers le tri : séparer le bruit légitime (mes installations) du vrai signal.",
  },
  {
    slug: "ir-012-creation-compte-admin-homelab",
    id: "IR-012",
    title: "Scénario Windows : un attaquant se crée un compte admin",
    date: "16 décembre 2026",
    severity: "élevée",
    verdict: "Exercice : élévation détectée nativement (niveau 12)",
    tags: ["Homelab", "Purple team", "Windows", "Persistance", "Compte admin", "T1136.001"],
    summary:
      "Deuxième scénario Windows. Après avoir pris pied, un attaquant veut durer : il se crée son propre compte et le hisse administrateur, pour garder l'accès même si on change les mots de passe. Je rejoue exactement ça sur la victime. L'ajout du compte au groupe des administrateurs déclenche une alerte rouge native (niveau 12). Au passage, une vraie leçon de terrain : la commande a d'abord échoué parce que le groupe s'appelle « Administrateurs » en français, pas « Administrators ».",
    context:
      "Créer un compte local et l'ajouter aux administrateurs est une technique de persistance et d'élévation de privilèges très courante : le compte survit aux changements de mot de passe des comptes existants, et passe souvent inaperçu dans une longue liste d'utilisateurs. MITRE la classe en T1136.001 (Create Account : Local Account) pour la création, et en manipulation de compte pour l'ajout au groupe admin. Côté Windows, ces actions laissent des traces nettes dans le journal de sécurité : événement 4720 (compte créé) et 4732 (membre ajouté à un groupe de sécurité).",
    timeline: [
      { t: "22:46:53", e: "Sur la victime : net user hacker <mot de passe> /add. Le compte local « hacker » est créé (événement Windows 4720)" },
      { t: "22:47", e: "Tentative net localgroup Administrators hacker /add → échec, erreur 1376 : sur un Windows français, le groupe s'appelle « Administrateurs »" },
      { t: "22:48:46", e: "Contournement propre : Add-LocalGroupMember -SID S-1-5-32-544 (le SID du groupe admin, identique dans toutes les langues). hacker devient administrateur (événement 4732)" },
      { t: "22:48:48", e: "Wazuh : règle 60154 « Administrators Group Changed », niveau 12. L'élévation est détectée en alerte rouge, avec l'auteur (yusei) et le compte ajouté" },
    ],
    investigation: [
      {
        q: "Qu'est-ce que le SIEM a vu, exactement ?",
        a: "L'événement de sécurité 4732 « un membre a été ajouté à un groupe local de sécurité ». Wazuh le remonte via sa règle native 60154 au niveau 12. Le détail de l'alerte donne tout ce qu'il faut pour enquêter : le groupe visé (Builtin\\Administrateurs, SID S-1-5-32-544), le compte ajouté (le SID du nouveau « hacker »), et surtout QUI a fait l'action (le compte yusei). C'est la chaîne complète : qui, quoi, quand.",
      },
      {
        q: "Pourquoi la création du compte est-elle moins visible que l'élévation ?",
        a: "Parce qu'un nouveau compte, en soi, est une opération d'administration banale (événement 4720, faible gravité). Ce qui est anormal, c'est de le hisser administrateur : c'est là que Wazuh lève le niveau 12. L'analyste doit corréler les deux — un compte créé PUIS passé admin dans la foulée, hors de tout contexte légitime, est un signal fort de persistance. Isolés, chacun est discret ; ensemble, ils racontent une attaque.",
      },
      {
        q: "L'erreur 1376, c'est juste une maladresse ?",
        a: "Non, c'est une vraie leçon. La commande net localgroup Administrators a échoué parce que les noms de groupes sont traduits : « Administrators » en anglais, « Administrateurs » en français. Un attaquant qui code en dur le nom anglais se plante sur un poste français — et c'est aussi un piège pour l'analyste qui écrit des règles. La parade robuste : viser le SID (S-1-5-32-544), qui ne change jamais, quelle que soit la langue du système.",
      },
      {
        q: "Comment renforcer la détection et limiter le risque ?",
        a: "Surveiller spécifiquement les événements 4720 (création de compte) et 4732 (ajout à un groupe privilégié), et alerter dès qu'ils s'enchaînent. Côté prévention : limiter qui peut créer des comptes et modifier le groupe administrateurs, revoir régulièrement la liste des admins locaux, et privilégier des comptes nominatifs plutôt que des comptes partagés où un intrus se cache facilement.",
      },
    ],
    mitre: [
      { id: "T1136.001", name: "Create Account: Local Account", note: "Compte local « hacker » créé (net user /add, événement 4720)" },
      { id: "T1098", name: "Account Manipulation", note: "Ajout du compte aux administrateurs (événement 4732) : règle native 60154, niveau 12 (Wazuh l'étiquette T1484)" },
    ],
    actions: [
      "Fait : scénario rejoué sur la victime — création du compte local « hacker » puis ajout au groupe administrateurs via son SID",
      "Constat : l'élévation (ajout au groupe admin) est détectée nativement par la règle 60154 (niveau 12), avec l'auteur et le compte visé",
      "Leçon terrain : net localgroup « Administrators » échoue sur un Windows français (erreur 1376) ; viser le SID S-1-5-32-544 est robuste quelle que soit la langue",
      "Durcissement (hors exercice) : alerte sur l'enchaînement 4720→4732, revue régulière des admins locaux, comptes nominatifs, moindre privilège",
      "Nettoyage prévu : suppression du compte « hacker » en fin d'exercice",
    ],
    lesson:
      "Une attaque se lit dans l'enchaînement, pas dans l'événement isolé : un compte créé est banal, le même compte hissé administrateur dans la foulée est une alerte rouge. Et toujours viser l'identifiant stable (le SID) plutôt que le nom, qui change avec la langue — pour l'attaquant comme pour le défenseur.",
  },
  {
    slug: "ir-013-persistance-registre-homelab",
    id: "IR-013",
    title: "Scénario Windows : persistance par clé de registre « Run »",
    date: "16 décembre 2026",
    severity: "moyenne",
    verdict: "Exercice : détecté nativement, mais discret (niveau 6)",
    tags: ["Homelab", "Purple team", "Windows", "Persistance", "Registre", "Sysmon", "T1547.001"],
    summary:
      "Dernier scénario Windows. Pour survivre à un redémarrage, un attaquant inscrit son code dans une clé « Run » du registre : tout ce qui s'y trouve est relancé à chaque ouverture de session. Je le simule sur la victime. Sysmon capte la modification et Wazuh la détecte (règle 92302, T1547.001) — mais seulement au niveau 6, bien plus discret que les deux scénarios précédents (niveau 12). Une règle heuristique ajoute une alerte niveau 10 sur le contenu écrit.",
    context:
      "Les clés « Run » du registre (HKCU et HKLM, ...\\CurrentVersion\\Run) listent les programmes à lancer automatiquement à chaque connexion. C'est un mécanisme Windows légitime (OneDrive y figure), mais aussi l'une des techniques de persistance les plus utilisées : MITRE la classe en T1547.001 (Boot or Logon Autostart Execution : Registry Run Keys / Startup Folder). L'attaquant y place une commande — souvent un PowerShell caché — qui se relancera indéfiniment.",
    timeline: [
      { t: "23:00:26", e: "Sur la victime : reg add ...\\CurrentVersion\\Run /v Updater /d \"powershell -WindowStyle Hidden -Command ...\". Sysmon enregistre l'écriture (event 13, RegistryValueSet)" },
      { t: "23:00:28", e: "Wazuh : règle 92302 « Registry entry to be executed on next logon was modified using reg.exe », niveau 6, étiquetée T1547.001" },
      { t: "23:00:28", e: "Deuxième alerte, 92041 niveau 10 : une règle heuristique juge la valeur écrite « suspecte » (motif de type Base64)" },
      { t: "Contraste", e: "PowerShell encodé et compte admin montaient au niveau 12 ; ici la persistance registre reste au niveau 6, plus facile à manquer" },
    ],
    investigation: [
      {
        q: "Comment Wazuh a-t-il vu la modification ?",
        a: "Grâce à Sysmon, encore. Sa configuration surveille spécifiquement les clés « Run » et génère un événement 13 (RegistryValueSet) à chaque écriture. L'alerte contient tout : la clé visée (...\\CurrentVersion\\Run\\Updater), la valeur écrite (le PowerShell caché), le programme qui a fait la modification (reg.exe) et l'utilisateur. Sans Sysmon, cette écriture dans le registre serait restée totalement invisible.",
      },
      {
        q: "Pourquoi seulement un niveau 6, alors que c'est de la persistance ?",
        a: "Parce que modifier une clé Run est aussi une opération parfaitement légitime : des logiciels le font à l'installation (OneDrive, mises à jour…). Wazuh ne peut donc pas crier « attaque » à chaque écriture, sous peine de noyer l'analyste sous les faux positifs. Il signale l'événement à un niveau modéré (6), à charge pour l'analyste de juger : le programme ajouté est-il connu ? La commande est-elle un PowerShell caché ? C'est tout l'enjeu du tri.",
      },
      {
        q: "Et l'alerte de niveau 10 ?",
        a: "La règle 92041 analyse le contenu de la valeur écrite et l'a jugée « de type Base64 », un motif souvent lié à du code obfusqué. C'est une heuristique utile mais imparfaite : elle élève la gravité sur la forme de la donnée, sans certitude. Elle illustre une bonne pratique de détection — ne pas se contenter de l'action (une clé Run modifiée), mais aussi inspecter ce qui est écrit.",
      },
      {
        q: "Comment un analyste repère-t-il ce genre de persistance ?",
        a: "En surveillant les écritures dans les clés d'autostart et en les confrontant à une liste de ce qui est normal (allowlisting). Une valeur « Updater » qui lance un PowerShell caché n'a rien à faire là. Outils utiles : autoruns de Sysinternals pour auditer tous les points de démarrage, et une règle qui alerte dès qu'une clé Run pointe vers powershell, cmd, mshta ou un script.",
      },
    ],
    mitre: [
      { id: "T1547.001", name: "Boot or Logon Autostart Execution: Registry Run Keys / Startup Folder", note: "Clé HKCU ...\\CurrentVersion\\Run\\Updater pointant vers un PowerShell caché ; Sysmon event 13, règle native 92302 (niveau 6)" },
    ],
    actions: [
      "Fait : persistance simulée via une clé Run (reg add), détectée par la règle native 92302 (niveau 6, T1547.001) grâce à Sysmon (event 13)",
      "Constat : détection réelle mais discrète (niveau 6), car modifier une clé Run est aussi une action légitime — l'analyste doit trier",
      "Observation : la règle heuristique 92041 (niveau 10) a signalé la valeur écrite comme « de type Base64 », inspectant le contenu et pas seulement l'action",
      "Durcissement (hors exercice) : allowlisting des points de démarrage, audit régulier avec autoruns, alerte si une clé Run pointe vers powershell/cmd/mshta",
      "Bilan Windows : trois scénarios (PowerShell encodé, compte admin, persistance registre), tous détectés nativement grâce à Sysmon — angles couverts : exécution, persistance, élévation",
    ],
    lesson:
      "Toutes les attaques ne crient pas de la même façon : une persistance par clé Run, techniquement banale car proche d'une action légitime, ne déclenche qu'un niveau modéré. La détection ne suffit pas — c'est le tri de l'analyste, aidé par un bon capteur (Sysmon), qui transforme un signal discret en incident traité.",
  },
  {
    slug: "ir-014-password-spraying-ad",
    id: "IR-014",
    title: "Scénario Active Directory : password spraying sur le domaine",
    date: "24 décembre 2026",
    severity: "moyenne",
    verdict: "Exercice : détecté (règle maison 100200, niveau 10)",
    tags: ["Homelab", "Active Directory", "Purple team", "Wazuh 100200", "4776", "Password spraying", "T1110.003"],
    summary:
      "Premier scénario sur mon nouveau contrôleur de domaine. Le password spraying, c'est l'inverse de la force brute classique : au lieu d'essayer mille mots de passe sur un compte (qui se bloque vite), l'attaquant essaie un seul mot de passe plausible sur beaucoup de comptes. Depuis Kali, je teste « Hiver2026! » sur toute une liste d'utilisateurs du domaine corp.lab. Un seul compte cède (alice.martin). Côté SIEM, chaque échec remonte en 4776 ; ma règle maison 100200 corrèle « plusieurs comptes différents en échec en peu de temps » et lève une alerte de niveau 10.",
    context:
      "Le password spraying (MITRE T1110.003) contourne les verrouillages de compte : en n'essayant qu'un ou deux mots de passe par compte, l'attaquant reste sous le seuil de blocage, mais balaie tout l'annuaire. C'est l'une des premières techniques d'un attaquant qui a déjà un pied sur le réseau et veut un compte valide. Difficulté pour la détection : chaque échec isolé est banal (un utilisateur se trompe) — ce qui trahit l'attaque, c'est le motif : beaucoup de comptes différents qui échouent presque en même temps, depuis une même source.",
    timeline: [
      { t: "T0", e: "Depuis Kali (zone victimes) : nxc smb 10.20.0.20 -u users.txt -p 'Hiver2026!' --continue-on-success" },
      { t: "T0", e: "Le contrôleur de domaine valide chaque identifiant : succès pour alice.martin, échec pour les autres (bob.durand, chloe.petit, svc-sql…)" },
      { t: "T0 + qq s", e: "Sur le DC, chaque échec NTLM génère un événement 4776 (« validation des informations d'identification »), statut 0xc000006a, avec le nom du compte visé" },
      { t: "T0 + qq s", e: "Wazuh : règle native 60104 (niveau 5) par échec, puis ma règle 100200 (niveau 10) quand 3 comptes différents échouent en moins de 120 s" },
    ],
    investigation: [
      {
        q: "Pourquoi des événements 4776, et pas les 4625/4771 attendus ?",
        a: "C'est le piège de ce scénario. On s'attend à du 4625 (échec d'ouverture de session) ou du 4771 (pré-authentification Kerberos échouée). Mais nxc passe par SMB/NTLM : le DC journalise alors un 4776, « l'ordinateur a tenté de valider les informations d'identification d'un compte », avec un code d'erreur 0xc000006a (mauvais mot de passe). Leçon pratique : il faut vérifier dans le SIEM quel événement l'attaque génère réellement, pas celui qu'on imagine.",
      },
      {
        q: "Comment distinguer un spraying d'un simple utilisateur distrait ?",
        a: "Par la corrélation. Un échec sur un compte, c'est du bruit. Ma règle 100200 ne se déclenche que si plusieurs comptes DIFFÉRENTS échouent dans une courte fenêtre. Techniquement, elle s'appuie sur la règle native des échecs (if_matched_sid 60104), filtre l'événement 4776, et utilise un champ différent (different_field sur le nom du compte visé) avec une fréquence de 3 comptes en 120 secondes. C'est exactement la signature du spraying : un mot de passe, beaucoup de comptes.",
      },
      {
        q: "Qu'est-ce qui rend alice.martin vulnérable ?",
        a: "Un mot de passe faible et « devinable » : « Hiver2026! » respecte la politique de complexité (majuscule, chiffre, caractère spécial) mais suit un schéma ultra-courant saison+année. Les deux autres comptes utilisateurs, avec des mots de passe réellement aléatoires, résistent. C'est tout l'intérêt du spraying : il ne casse pas un mot de passe, il trouve le maillon faible.",
      },
      {
        q: "Et en production, comment on s'en protège ?",
        a: "MFA (le mot de passe seul ne suffit plus), politique de mots de passe interdisant les schémas courants, verrouillage intelligent, et surveillance du motif « 1 source → N comptes » — exactement ce que fait cette règle. Côté Blue Team, c'est un signal à haute valeur : il précède souvent une compromission réussie.",
      },
    ],
    mitre: [
      { id: "T1110.003", name: "Brute Force: Password Spraying", note: "Un mot de passe plausible testé sur de nombreux comptes du domaine ; détecté par corrélation (règle maison 100200, niveau 10) sur les événements 4776" },
    ],
    actions: [
      "Fait : spraying rejoué depuis Kali (nxc/SMB) contre le DC corp.lab ; alice.martin (mot de passe faible) compromise, les comptes à mot de passe fort résistent",
      "Détection : règle maison 100200 (niveau 10, T1110.003) — corrèle 3 comptes différents en échec (4776) en moins de 120 s depuis une même source",
      "Leçon de terrain : l'attaque génère du 4776 (NTLM) et non du 4625/4771 — toujours vérifier l'événement réel dans le SIEM",
      "Durcissement (hors exercice) : MFA, interdiction des mots de passe à schéma saison+année, verrouillage, supervision du motif 1→N",
    ],
    lesson:
      "La force d'une détection n'est pas dans l'événement unique mais dans la corrélation : un échec est du bruit, dix comptes qui échouent ensemble depuis une source sont une attaque. Et avant d'écrire une règle, on regarde quel événement l'attaque produit vraiment — ici 4776, pas celui qu'on attendait.",
  },
  {
    slug: "ir-015-kerberoasting-ad",
    id: "IR-015",
    title: "Scénario Active Directory : Kerberoasting (et la règle qui refusait de se déclencher)",
    date: "24 décembre 2026",
    severity: "élevée",
    verdict: "Exercice : détecté après investigation (règle 100210, niveau 12)",
    tags: ["Homelab", "Active Directory", "Kerberos", "Wazuh 100210", "4769", "RC4", "Kerberoasting", "T1558.003"],
    summary:
      "Avec un simple compte de domaine, un attaquant peut demander un « ticket de service » Kerberos pour n'importe quel compte de service, puis casser son mot de passe hors ligne, tranquillement. C'est le Kerberoasting. Je le rejoue contre svc-sql et je récupère son mot de passe (« Password1 ») en quelques secondes. Mais le plus instructif a été la détection : ma règle était correcte et ne se déclenchait pas. L'enquête a révélé qu'une règle native de Wazuh « volait » l'événement — un vrai problème de detection engineering, résolu puis validé (niveau 12).",
    context:
      "Kerberoasting (MITRE T1558.003) exploite un mécanisme normal de Kerberos : tout utilisateur authentifié peut demander un ticket de service (TGS) pour un compte qui porte un SPN (Service Principal Name). Ce ticket est chiffré avec le hash du mot de passe du compte de service. Si l'attaquant force le serveur à le lui donner en RC4 (type de chiffrement 0x17, plus faible qu'AES), il peut tester des millions de mots de passe hors ligne jusqu'à retrouver celui du compte. Aucune alerte « échec » ne se déclenche : la demande de ticket, elle, est parfaitement légitime.",
    timeline: [
      { t: "T0", e: "Depuis Kali : impacket-GetUserSPNs -dc-ip 10.20.0.20 corp.lab/alice.martin:'…' -request" },
      { t: "T0", e: "Le DC renvoie un ticket de service pour svc-sql, au format $krb5tgs$23$ (le 23 = RC4)" },
      { t: "T0 + s", e: "Craquage hors ligne : john --format=krb5tgs avec rockyou → mot de passe retrouvé : « Password1 » (hashcat refusait, manque de mémoire GPU sur le Kali du lab — john fait le travail en CPU)" },
      { t: "Détection", e: "Sur le DC : événement 4769 (ticket de service demandé) avec ticketEncryptionType 0x17 et serviceName svc-sql — mais AUCUNE alerte côté Wazuh malgré une règle en place" },
      { t: "Après correction", e: "Attaque rejouée : règle 100210 « Kerberoasting probable » niveau 12 déclenchée" },
    ],
    investigation: [
      {
        q: "Comment détecter une demande de ticket qui est… normale ?",
        a: "On ne détecte pas la demande, on détecte l'anomalie dans la demande. Le signal d'alarme du Kerberoasting, c'est un ticket de service demandé en RC4 (ticketEncryptionType = 0x17) alors que le domaine sait faire de l'AES (0x12). Ma règle 100210 cible donc : événement 4769 + chiffrement 0x17 + un nom de service qui n'est pas krbtgt. C'est précis et peu bruyant.",
      },
      {
        q: "La règle était correcte… mais rien ne sortait. Pourquoi ?",
        a: "Le cœur de l'enquête. D'abord, j'ai prouvé que l'événement arrivait bien : en activant l'archivage de tous les événements reçus par le manager (logall_json), j'ai retrouvé mon 4769 svc-sql, correctement décodé. Donc ni l'agent ni l'ingestion n'étaient en cause. Le problème était dans le moteur de règles : une règle native, 92651 (« Successful Remote Logon », niveau 0), attrape TOUT événement de connexion réussie venant d'une IP distante — donc mon 4769 venu de Kali. Comme Wazuh descend dans le premier enfant qui correspond, 92651 « prenait » l'événement et le rabaissait au niveau 0, avant même que ma règle soit évaluée.",
      },
      {
        q: "Comment l'as-tu confirmé, et corrigé ?",
        a: "Confirmé en comparant : les 4769 des comptes machine (venus de l'adresse locale ::1) remontaient, mais pas ceux venus de Kali (une IP distante) — exactement le critère de 92651. Corrigé en « rattachant » ma règle 100210 à 92651 (if_sid 92651) au lieu de la règle générique 60106 : désormais, quand 92651 reconnaît la connexion distante, Wazuh évalue ma règle juste après, qui requalifie l'événement en Kerberoasting niveau 12. Attaque rejouée : alerte au rendez-vous.",
      },
      {
        q: "Qu'est-ce que ça apprend sur le métier de detection engineer ?",
        a: "Qu'une règle « juste » sur le papier peut être silencieuse à cause de l'ordre d'évaluation des règles. Le bon réflexe n'est pas de bidouiller au hasard : on isole la panne étape par étape (l'événement est-il généré ? reçu ? décodé ? quelle règle le capte ?), avec les bons outils (logall_json, l'inspection du jeu de règles natif). C'est de l'investigation, comme sur un incident réel.",
      },
    ],
    mitre: [
      { id: "T1558.003", name: "Steal or Forge Kerberos Tickets: Kerberoasting", note: "Ticket de service (4769) demandé en RC4 (0x17) pour svc-sql, cassé hors ligne (john) ; détecté par la règle maison 100210 (niveau 12) après correction de l'ancrage" },
    ],
    actions: [
      "Fait : Kerberoasting rejoué (impacket-GetUserSPNs) contre svc-sql ; ticket RC4 extrait et mot de passe « Password1 » cassé hors ligne avec john",
      "Détection : règle maison 100210 (niveau 12, T1558.003) — 4769 + chiffrement RC4 (0x17) + service ≠ krbtgt",
      "Investigation : règle silencieuse diagnostiquée (logall_json + inspection du jeu de règles) → cause = la règle native 92651 captait l'événement avant la mienne ; corrigé par un ré-ancrage (if_sid 92651)",
      "Durcissement (hors exercice) : comptes de service en gMSA (mots de passe longs et tournants), désactiver RC4 au profit d'AES, surveiller les demandes de TGS en RC4",
    ],
    lesson:
      "Deux leçons en une. Côté attaque : un compte de service à mot de passe faible met tout le domaine en danger, sans bruit. Côté défense : une règle correcte peut rester muette à cause de l'ordre des règles — savoir isoler la panne (événement généré, reçu, décodé, capté par quelle règle) est une compétence de detection engineer à part entière.",
  },
  {
    slug: "ir-016-dcsync-ad",
    id: "IR-016",
    title: "Scénario Active Directory : DCSync, le vol des secrets du domaine",
    date: "24 décembre 2026",
    severity: "élevée",
    verdict: "Exercice : détecté (règle maison 100220, niveau 12)",
    tags: ["Homelab", "Active Directory", "DCSync", "Wazuh 100220", "4662", "Réplication", "T1003.006"],
    summary:
      "Le scénario le plus grave : DCSync. En se faisant passer pour un contrôleur de domaine, un attaquant qui a assez de droits demande au vrai DC de lui « répliquer » les secrets de l'annuaire — c'est-à-dire tous les hash de mots de passe, dont celui du compte krbtgt, la clé maîtresse qui permet de forger des tickets en or (Golden Ticket). Je le rejoue avec secretsdump : tous les hash du domaine tombent, krbtgt compris. La réplication étant un mécanisme normal entre DC, la détecter demande une règle fine sur l'événement 4662 — validée ici au niveau 12.",
    context:
      "DCSync (MITRE T1003.006) abuse du protocole de réplication d'Active Directory (DRSUAPI). Normalement, les contrôleurs de domaine se synchronisent entre eux en se répliquant les données de l'annuaire. Un compte disposant des droits « DS-Replication-Get-Changes » (par défaut : les administrateurs du domaine) peut déclencher cette réplication depuis n'importe quelle machine. Résultat : on obtient les hash de tous les comptes sans jamais toucher au DC en tant que tel, ni déposer d'outil dessus. Récupérer le hash de krbtgt, c'est obtenir les clés du royaume : il permet de forger des tickets Kerberos valides pour n'importe qui, indéfiniment.",
    timeline: [
      { t: "T0", e: "Depuis Kali : impacket-secretsdump -just-dc-ntlm 'corp.lab/administrateur@10.20.0.20'" },
      { t: "T0", e: "Le DC accepte la réplication et renvoie tous les hash NTLM : administrateur (500), krbtgt (502), alice.martin, bob.durand, svc-sql…" },
      { t: "T0", e: "Sur le DC : événements 4662 (« opération sur un objet ») avec les GUID de réplication 1131f6aa (Get-Changes) et 1131f6ad (Get-Changes-All), demandés par le compte Administrateur" },
      { t: "Détection", e: "Wazuh : règle maison 100220 « DCSync possible (réplication des secrets AD) » niveau 12, T1003.006" },
    ],
    investigation: [
      {
        q: "Comment repérer une réplication, puisque c'est un mécanisme légitime ?",
        a: "Par deux indices combinés. D'abord, l'événement 4662 doit porter les GUID des droits de réplication sensibles : 1131f6aa-… (DS-Replication-Get-Changes) et 1131f6ad-… (…-All). Ensuite — et c'est ce qui fait la différence — ce droit doit être exercé par un compte qui n'est PAS un contrôleur de domaine. Une vraie réplication est faite par un DC (compte machine finissant par $). Ici, c'est le compte « Administrateur » (un utilisateur) : l'anomalie saute aux yeux.",
      },
      {
        q: "Comment cette logique est-elle traduite dans la règle ?",
        a: "La règle 100220 cible : événement 4662 + le champ properties contenant un des deux GUID de réplication + un nom de compte qui ne finit pas par « $ » (donc pas un DC). Ces trois conditions ensemble sont très spécifiques au DCSync — en production mono-DC comme ici, il n'y a aucune réplication légitime, donc zéro faux positif attendu.",
      },
      {
        q: "Il a fallu un ajustement technique pour cette règle ?",
        a: "Oui, instructif. Aucune règle native ne gère le 4662 : j'ai d'abord essayé de rattacher ma règle directement au décodeur des événements Windows, mais elle restait muette — l'événement était « consommé » par la règle de base. En inspectant la chaîne de règles, j'ai vu que mon 4662 (un succès d'audit) correspond à la règle native 60103 (« Windows audit success event »), qui n'a aucun enfant pour le 4662. En rattachant ma règle à 60103, elle devient la seule à correspondre : l'alerte sort au niveau 12. Même méthode que pour le Kerberoasting : trouver la bonne règle parente.",
      },
      {
        q: "Pourquoi c'est l'attaque la plus critique du lab ?",
        a: "Parce qu'elle donne tout. Avec le hash de krbtgt, un attaquant forge un Golden Ticket : un ticket Kerberos valide pour n'importe quel compte, y compris un admin, qui survit même à un changement de mot de passe des utilisateurs. La seule vraie remédiation après un DCSync avéré est de réinitialiser krbtgt deux fois. D'où l'importance de détecter la réplication anormale au moment où elle se produit.",
      },
    ],
    mitre: [
      { id: "T1003.006", name: "OS Credential Dumping: DCSync", note: "Réplication DRSUAPI déclenchée par un compte non-DC ; événements 4662 portant les GUID 1131f6aa / 1131f6ad ; détecté par la règle maison 100220 (niveau 12)" },
    ],
    actions: [
      "Fait : DCSync rejoué (impacket-secretsdump) depuis Kali ; tous les hash du domaine extraits, krbtgt (502) compris",
      "Détection : règle maison 100220 (niveau 12, T1003.006) — 4662 + GUID de réplication (1131f6aa/1131f6ad) + compte qui n'est pas un DC",
      "Pré-requis mis en place : audit de l'accès au service d'annuaire (4662) activé par GPO, et SACL de réplication sur la racine du domaine",
      "Durcissement (hors exercice) : limiter strictement les droits de réplication, surveiller tout 4662 de réplication hors DC, et en cas de DCSync avéré, réinitialiser krbtgt deux fois",
    ],
    lesson:
      "DCSync illustre pourquoi « administrateur du domaine » est un pouvoir à protéger comme un trésor : ce droit suffit à aspirer tous les secrets, krbtgt compris, sans poser le pied sur le DC. Côté détection, la clé est de distinguer la réplication légitime (entre DC) de la réplication abusive (par un compte utilisateur) — une règle de trois conditions bien choisies.",
  },
];