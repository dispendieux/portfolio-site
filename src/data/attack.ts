// Couverture MITRE ATT&CK du SOC : uniquement ce qui est prouvé, avec la preuve.
// vert = détecté et vérifié ; orange = règle en place, pas encore rejouée ;
// cyan = bloqué en amont (prévention) ; gris = pas encore couvert (prévu).

export type Status = "teste" | "partiel" | "bloque" | "prevu";
export type Lang = "fr" | "en";
type T = { fr: string; en: string };

export type Technique = {
  id: string;
  name: string;
  status: Status;
  how: T;
  href?: string;
};

export type Tactic = { id: string; name: T; techniques: Technique[] };

export const statusLabel: Record<Status, T> = {
  teste: { fr: "détecté et vérifié", en: "detected and verified" },
  partiel: { fr: "règle en place, à rejouer", en: "rule in place, to be replayed" },
  bloque: { fr: "bloqué en amont", en: "blocked upstream" },
  prevu: { fr: "prévu", en: "planned" },
};

export const tactics: Tactic[] = [
  {
    id: "TA0043",
    name: { fr: "Reconnaissance", en: "Reconnaissance" },
    techniques: [
      {
        id: "T1595",
        name: "Active Scanning",
        status: "teste",
        how: { fr: "Wazuh 5740 / 5762 : connexions SSH ouvertes puis coupées, vues en production (IR-002)", en: "Wazuh 5740 / 5762: SSH connections opened then dropped, seen in production (IR-002)" },
        href: "/rapports/ir-002-bots-ssh/",
      },
    ],
  },
  {
    id: "TA0001",
    name: { fr: "Accès initial", en: "Initial Access" },
    techniques: [
      {
        id: "T1078",
        name: "Valid Accounts",
        status: "teste",
        how: { fr: "Toute connexion hors des comptes attendus est comptée et affichée sur ce site ; 4 connexions root détectées, enquêtées et expliquées (IR-004)", en: "Any login outside the expected accounts is counted and shown on this site; 4 root logins detected, investigated and explained (IR-004)" },
        href: "/rapports/ir-004-connexions-root/",
      },
      {
        id: "T1190",
        name: "Exploit Public-Facing Application",
        status: "teste",
        how: { fr: "Homelab (IR-008) : injection SQL détectée nativement (31106) puis priorisée par la règle 100130 (niveau 10). En production : prévenue (site statique sans base, CSP stricte, ZAP à chaque déploiement)", en: "Homelab (IR-008): SQL injection natively detected (31106) then prioritised by rule 100130 (level 10). In production: prevented (static site with no database, strict CSP, ZAP on every deploy)" },
        href: "/rapports/ir-008-injection-sql-homelab/",
      },
      {
        id: "T1195.002",
        name: "Compromise Software Supply Chain",
        status: "bloque",
        how: { fr: "Actions épinglées par SHA, binaires vérifiés par signature, image signée vérifiée par le serveur avant déploiement", en: "Actions pinned by SHA, binaries verified by signature, signed image verified by the server before deploying" },
        href: "/projets/secure-pipeline/",
      },
    ],
  },
  {
    id: "TA0002",
    name: { fr: "Exécution", en: "Execution" },
    techniques: [
      {
        id: "T1059.001",
        name: "PowerShell",
        status: "teste",
        how: { fr: "Homelab (IR-011) : PowerShell encodé (Base64) sur une victime Windows ; Sysmon capture la ligne de commande, détecté nativement par la règle 92057 (niveau 12)", en: "Homelab (IR-011): encoded (Base64) PowerShell on a Windows victim; Sysmon captures the command line, natively detected by rule 92057 (level 12)" },
        href: "/rapports/ir-011-powershell-encode-homelab/",
      },
      {
        id: "T1059.007",
        name: "JavaScript",
        status: "teste",
        how: { fr: "XSS réfléchi (dont vol de cookie) sur DVWA ; détecté par la règle web réussie 100130 (niveau 10)", en: "Reflected XSS (incl. cookie theft) on DVWA; caught by the successful-web-attack rule 100130 (level 10)" },
        href: "/rapports/ir-009-xss-homelab/",
      },
    ],
  },
  {
    id: "TA0003",
    name: { fr: "Persistance", en: "Persistence" },
    techniques: [
      {
        id: "T1136.001",
        name: "Create Account: Local Account",
        status: "teste",
        how: { fr: "Homelab (IR-012) : compte local « hacker » créé puis hissé administrateur ; l'élévation déclenche la règle native 60154 « Administrators Group Changed » (niveau 12)", en: "Homelab (IR-012): local account \"hacker\" created then elevated to administrator; the elevation fires native rule 60154 \"Administrators Group Changed\" (level 12)" },
        href: "/rapports/ir-012-creation-compte-admin-homelab/",
      },
      {
        id: "T1547.001",
        name: "Boot or Logon Autostart Execution: Registry Run Keys",
        status: "teste",
        how: { fr: "Homelab (IR-013) : clé Run du registre modifiée (reg.exe) pour relancer un PowerShell caché ; Sysmon event 13, règle native 92302 (niveau 6)", en: "Homelab (IR-013): registry Run key modified (reg.exe) to relaunch a hidden PowerShell; Sysmon event 13, native rule 92302 (level 6)" },
        href: "/rapports/ir-013-persistance-registre-homelab/",
      },
      {
        id: "T1098.004",
        name: "SSH Authorized Keys",
        status: "prevu",
        how: { fr: "Surveillance d'intégrité (FIM) des fichiers authorized_keys à ajouter", en: "File integrity monitoring (FIM) of authorized_keys files to add" },
      },
      {
        id: "T1505.003",
        name: "Web Shell",
        status: "teste",
        how: { fr: "Web shell PHP déposé via l'upload DVWA puis exécuté ; règle maison 100120 (pcre2, niveau 12) sur l'accès à un .php dans uploads/", en: "PHP web shell dropped via DVWA upload then executed; custom rule 100120 (pcre2, level 12) on access to a .php in uploads/" },
        href: "/rapports/ir-007-web-shell-homelab/",
      },
    ],
  },
  {
    id: "TA0004",
    name: { fr: "Élévation de privilèges", en: "Privilege Escalation" },
    techniques: [
      {
        id: "T1548.003",
        name: "Sudo and Sudo Caching",
        status: "teste",
        how: { fr: "Chaque sudo vers root remonte (5402), premier sudo d'un compte signalé (5403) ; vu et expliqué dans IR-001", en: "Every sudo to root is reported (5402), first sudo of an account flagged (5403); seen and explained in IR-001" },
        href: "/rapports/ir-001-mode-promiscuite/",
      },
    ],
  },
  {
    id: "TA0005",
    name: { fr: "Évasion des défenses", en: "Defense Evasion" },
    techniques: [
      {
        id: "T1562.001",
        name: "Impair Defenses: Disable Tools",
        status: "partiel",
        how: { fr: "Arrêt de l'agent signalé (506), vu pendant l'installation ; à rejouer comme une attaque", en: "Agent stop reported (506), seen during install; to be replayed as an attack" },
      },
      {
        id: "T1070.002",
        name: "Clear Linux or Mac System Logs",
        status: "partiel",
        how: { fr: "Règle d'audit log_tamper en production (suppression ou troncature dans /var/log par une session humaine) ; à rejouer", en: "log_tamper audit rule in production (deletion or truncation in /var/log by a human session); to be replayed" },
      },
    ],
  },
  {
    id: "TA0006",
    name: { fr: "Accès aux identifiants", en: "Credential Access" },
    techniques: [
      {
        id: "T1110.001",
        name: "Password Guessing",
        status: "teste",
        how: { fr: "Homelab (IR-006) : force brute hydra détectée par la règle 100112, puis compromission confirmée par 100113 (niveau 12). En production (IR-002) : Wazuh 5710/5718 + bannissement fail2ban", en: "Homelab (IR-006): hydra brute force caught by rule 100112, then compromise confirmed by 100113 (level 12). In production (IR-002): Wazuh 5710/5718 + fail2ban ban" },
        href: "/rapports/ir-006-force-brute-ssh-homelab/",
      },
      {
        id: "T1110.003",
        name: "Brute Force: Password Spraying",
        status: "teste",
        how: { fr: "Homelab AD (IR-014) : un mot de passe testé sur de nombreux comptes du domaine ; règle maison 100200 (niveau 10) qui corrèle 3 comptes différents en échec (4776) en moins de 120 s", en: "AD homelab (IR-014): one password tried across many domain accounts; custom rule 100200 (level 10) correlating 3 different accounts failing (4776) within 120 s" },
        href: "/rapports/ir-014-password-spraying-ad/",
      },
      {
        id: "T1558.003",
        name: "Steal or Forge Kerberos Tickets: Kerberoasting",
        status: "teste",
        how: { fr: "Homelab AD (IR-015) : ticket de service (4769) demandé en RC4 (0x17) pour svc-sql, cassé hors ligne ; règle maison 100210 (niveau 12), déclenchée après correction d'un court-circuit par une règle native", en: "AD homelab (IR-015): service ticket (4769) requested in RC4 (0x17) for svc-sql, cracked offline; custom rule 100210 (level 12), fired after fixing a native-rule shadowing" },
        href: "/rapports/ir-015-kerberoasting-ad/",
      },
      {
        id: "T1003.006",
        name: "OS Credential Dumping: DCSync",
        status: "teste",
        how: { fr: "Homelab AD (IR-016) : réplication DRSUAPI (secretsdump) déclenchée par un compte non-DC ; règle maison 100220 (niveau 12) sur l'événement 4662 + GUID de réplication (1131f6aa/1131f6ad)", en: "AD homelab (IR-016): DRSUAPI replication (secretsdump) triggered by a non-DC account; custom rule 100220 (level 12) on event 4662 + replication GUIDs (1131f6aa/1131f6ad)" },
        href: "/rapports/ir-016-dcsync-ad/",
      },
      {
        id: "T1552.001",
        name: "Credentials In Files",
        status: "bloque",
        how: { fr: "Gitleaks bloque tout secret avant le merge ; push protection GitHub activée", en: "Gitleaks blocks any secret before merge; GitHub push protection enabled" },
        href: "/projets/vuln-lab/",
      },
      {
        id: "T1040",
        name: "Network Sniffing",
        status: "teste",
        how: { fr: "Règle 80710 conservée en niveau 10, faux positifs Docker réglés par ma règle 100100, vérifiée en conditions réelles (IR-001)", en: "Rule 80710 kept at level 10, Docker false positives tuned by my rule 100100, verified live (IR-001)" },
        href: "/rapports/ir-001-mode-promiscuite/",
      },
    ],
  },
  {
    id: "TA0007",
    name: { fr: "Découverte", en: "Discovery" },
    techniques: [
      {
        id: "T1046",
        name: "Network Service Discovery",
        status: "teste",
        how: { fr: "Scan nmap depuis Kali vers DVWA : règle maison 100110 (rafale de 4xx, niveau 10) + 100111 (sonde SSH)", en: "nmap scan from Kali to DVWA: custom rule 100110 (4xx burst, level 10) + 100111 (SSH probe)" },
        href: "/rapports/ir-005-scan-reseau-homelab/",
      },
      {
        id: "T1083",
        name: "File and Directory Discovery",
        status: "teste",
        how: { fr: "Traversée de répertoire (../../etc/passwd) sur DVWA ; détectée par la règle web réussie 100130 (niveau 10)", en: "Directory traversal (../../etc/passwd) on DVWA; caught by the successful-web-attack rule 100130 (level 10)" },
        href: "/rapports/ir-010-inclusion-fichier-homelab/",
      },
    ],
  },
];
