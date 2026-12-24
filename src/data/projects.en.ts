// English version of projects.ts: same projects, same order, translated text.
import { projects as fr, type Project } from "./projects";

type Text = Pick<Project, "tagline" | "context" | "built" | "decisions" | "proof"> & { tags?: string[] };

const en: Record<string, Text> = {
  "secure-pipeline": {
    tagline: "A reusable DevSecOps CI/CD chain that blocks the merge at the first serious problem.",
    tags: ["GitHub Actions", "Gitleaks", "Semgrep", "Trivy", "OPA / Rego", "Sigstore"],
    context:
      "Running scanners is easy. Making them reliable, impossible to bypass and safe themselves is much harder: in March 2026, Trivy was hijacked to steal the secrets of the pipelines using it.",
    built: [
      "A reusable workflow: secrets, code, dependencies, IaC and workflows checked in parallel",
      "Trivy installed from the binary, SHA-256 hash and Sigstore signature verified against the exact identity of the release workflow",
      "Rego policies (Conftest) with 16 unit tests: actions pinned by SHA, no pull_request_target, no root container",
      "Custom Semgrep rules, two of them born from false negatives found on vuln-lab",
    ],
    decisions: [
      { choice: "Commit SHAs rather than tags", why: "A tag can move, a SHA cannot. That is exactly what was exploited on trivy-action." },
      { choice: "Verified binary rather than a third-party action", why: "A dependency becomes a signed artifact, not a script run on trust." },
      { choice: "permissions: {} by default", why: "A scan job needs no secret: if it is compromised, there is nothing to steal." },
    ],
    proof: ["First run red, fixed, then green", "Dedicated page on the Trivy incident: timeline and countermeasures"],
  },
  "vuln-lab": {
    tagline: "A deliberately vulnerable API: red pipeline, findings triage, fixes, green pipeline.",
    tags: ["Node.js", "Express", "Triage", "OWASP Top 10", "CVSS"],
    context:
      "Showing that I can interpret scanner results, not just run them: telling real issues from noise, prioritising by actual exploitability, and looking for what the tools miss.",
    built: [
      "A notes API with 7 planted flaws: SQL injection, XSS, command injection, IDOR, JWT secret, dependencies, root container",
      "A fake secret pushed then \"deleted\", found by Gitleaks in the history",
      "One commit per fix, and the history cleaned up as in a real incident",
    ],
    decisions: [
      { choice: "My own app rather than a Juice Shop clone", why: "Every triage decision is mine and I can justify it line by line." },
      { choice: "Add rules rather than lower the threshold", why: "Fix false negatives without drowning the team in noise." },
    ],
    proof: ["22 raw alerts → 9 real issues, 1 false positive, 2 flaws missed by the tools", "Full triage register (TRIAGE.md)"],
  },
  "portfolio-site": {
    tagline: "This site: deployed only if every scan passes, without a single line of JavaScript.",
    tags: ["Astro", "Caddy", "Docker", "Strict CSP", "OWASP ZAP"],
    context: "A showcase site is an attack surface like any other. This one is treated as a production service.",
    built: [
      "Static site, zero JavaScript sent to the browser: the CSP forbids any script",
      "Non-root Caddy container, read-only file system",
      "Checked by secure-pipeline on every push, then scanned live by OWASP ZAP",
      "Signed image (keyless Sigstore) with its attested CycloneDX SBOM, published on ghcr.io",
      "The server verifies the signature and the exact workflow identity before running anything, with automatic rollback",
      "Automatic HTTPS (Let's Encrypt), HSTS, strict CSP, security headers including on error pages",
    ],
    decisions: [
      { choice: "Zero JavaScript", why: "No script, no exploitable XSS, and a CSP that can guarantee it." },
      { choice: "Deploy by digest, never by tag", why: "The server runs exactly the tested and signed image, byte for byte." },
      { choice: "Forced-command deploy key", why: "If the key leaks, it can do one thing only: deploy an image signed by this repository." },
    ],
    proof: [
      "Full chain green: scans, build, signature, deployment, ZAP attack",
      "ZAP found 404 pages without security headers: fixed and added to the tests",
    ],
  },
  "infra-vps": {
    tagline: "A hardened VPS rebuilt with one command: Ansible, Caddy, Docker, monitoring.",
    tags: ["Ansible", "Debian", "nftables", "Caddy", "Wazuh agent"],
    context: "The \"Ops\" side of DevSecOps: a server described as code, hardened, measured and monitored.",
    built: [
      "Ansible roles with no external dependency: admin user, SSH, sysctl, nftables firewall, fail2ban, Docker, site, deployment",
      "Key-only SSH, root closed, post-quantum key exchange (ML-KEM)",
      "Allow-list firewall with per-IP SSH connection limit, fail2ban with progressive banning",
      "Automatic security updates, audit log, persistent logs",
      "Wazuh agent linked to my homelab SOC through a dedicated WireGuard tunnel: SSH, fail2ban and site access logs reach the SIEM",
      "A second \"road-warrior\" WireGuard tunnel that relays homelab administration (Proxmox, Wazuh) from my phone, masqueraded behind the VPS, without exposing the lab or touching my anonymous VPN",
      "CIS Debian 13 audit fixes: auditd rules, file integrity (AIDE), logged sudo, restricted su; accepted deviations documented",
      "A timer that publishes the blocked threats every hour (totals only), shown on this site",
    ],
    decisions: [
      { choice: "Test on a real Debian 13 in CI", why: "Every push replays the playbook in a systemd container, checks that a second run changes nothing, then attacks it." },
      { choice: "Never flush the firewall rules", why: "A dedicated nftables table: Docker's rules survive updates." },
    ],
    proof: [
      "Attack tests in CI: root login refused, passwords refused, the attacker is banned by fail2ban",
      "Applied on the real server: 0 failures",
      "Tunnel test in CI: the agent reaches the SIEM, but a compromised lab can neither ping nor reach the server's SSH",
      "Admin tunnel test in CI: access limited to the phone only, relay masquerade verified, the SIEM tunnel stays intact",
    ],
  },
  "vpn-lab": {
    tagline: "My own VPN: WireGuard tunnel, kill switch, Tor-only administration, and stealth mode.",
    tags: ["WireGuard", "Tor", "nftables", "Unbound", "Xray / Reality"],
    context:
      "Understanding a VPN from the inside rather than buying one: building it, locking it down, then checking that it does not leak, over IPv4, IPv6 or DNS.",
    built: [
      "A Debian server whose SSH port is closed to the public: administration only goes through a Tor hidden service",
      "An IPv4 + IPv6 WireGuard tunnel for PC and phone, with one-command device creation and revocation",
      "An Unbound DNS resolver blocking about 349,000 ad and tracker domains",
      "A chained exit to a shared VPN, with a server-side kill switch",
      "A stealth tunnel (Xray, VLESS + Reality) that looks like normal HTTPS for networks that block VPNs",
      "Encrypted backup (age), automatic nightly reboot after updates, one-click check script",
    ],
    decisions: [
      { choice: "Test Tor access before closing the door", why: "The lockdown script refuses to run unless you are already connected over Tor: impossible to lock yourself out." },
      { choice: "Kill switch on both sides", why: "If a tunnel drops, traffic stops instead of leaving in clear." },
      { choice: "Be honest about the limits", why: "A personal VPN protects privacy, it does not make you anonymous: hence the chain to a shared VPN, and Tor for the rest." },
    ],
    proof: [
      "Outages caused on purpose: no page loads any more, then everything comes back",
      "No IPv4, IPv6, DNS or WebRTC leak observed, on PC and phone",
      "A key exposed on a screenshot: device revoked and replaced, lesson documented",
    ],
  },
  "homelab-soc": {
    tagline: "A mini-SOC on an old laptop: Proxmox, segmented networks, Wazuh SIEM, and replayed attacks that get detected.",
    tags: ["Proxmox VE", "Wazuh", "Sysmon", "Active Directory", "Segmentation", "MITRE ATT&CK"],
    context:
      "A SOC analyst spends the day reading alerts, investigating and writing. The best proof that I can do it is to have done it already: build the infrastructure, attack it, detect and document.",
    built: [
      "A ThinkPad turned into a Proxmox VE 9.3 hypervisor, installed without a USB stick (network boot from the Windows disk)",
      "Two isolated internal networks, \"SOC / Services\" and \"Victims\", routed and NATed by the host",
      "Allow-list Proxmox firewall: a victim can only talk to the attacker and the SIEM",
      "All-in-one Wazuh 4.14 (indexer, manager, dashboard), sized for 6 GB of RAM",
      "An unprivileged LXC container with Docker and Uptime Kuma to monitor the lab",
      "First production agent: this site's server, linked by a dedicated WireGuard tunnel",
      "A DVWA web victim (isolated container, clean backup to roll back) and a Kali attacker on my network that only sees the victims' zone",
      "A Windows 10 victim instrumented with Sysmon (SwiftOnSecurity config: fine visibility on processes, command lines and the registry), isolated in the victims' zone too",
      "A Windows Server 2022 domain controller (corp.lab domain) with test accounts, advanced audit policies via GPO and a Wazuh agent, to replay the Active Directory attack chain (spraying → Kerberoasting → DCSync)",
      "Custom detection rules, tested with wazuh-logtest and then by replaying the attack",
      "Remote access to the lab from my phone: a \"road-warrior\" WireGuard tunnel relayed by the site's server gives me Proxmox and Wazuh from anywhere, without exposing the lab on the Internet",
    ],
    decisions: [
      { choice: "Route rather than bridge", why: "Over Wi-Fi only one MAC address is accepted: the host becomes a router, like a home box." },
      { choice: "Separate SOC and victims", why: "As in a company: a compromised victim must never be able to reach the SIEM." },
      { choice: "Pinned versions, never latest", why: "\"latest\" pointed to an abandoned version: knowing exactly what runs is the basics." },
      { choice: "Remote access through the site's server, not my personal VPN", why: "Administering the lab from anywhere without ever linking my identity to my anonymous VPN: the two worlds stay separate." },
    ],
    proof: [
      "Sixteen analysis reports: four drawn from the production server's real alerts, twelve from attacks replayed in the lab (web, Windows and Active Directory)",
      "On the web side (DVWA): network scan, SSH brute force, web shell, SQL injection, XSS and directory traversal — six scenarios detected, by custom or native rules",
      "On the Windows side (Sysmon): encoded PowerShell (T1059.001), admin account creation (T1136.001) and registry Run-key persistence (T1547.001) — three scenarios natively detected",
      "On the Active Directory side (corp.lab DC): full chain of password spraying (T1110.003), Kerberoasting (T1558.003) and DCSync (T1003.006) — three scenarios replayed and detected by custom rules (100200/100210/100220)",
      "Ten custom detection rules, written then validated by replaying the attack — two AD detections unblocked by a real investigation of the Wazuh rule engine (shadowing by a native rule); a password seen on a screenshot treated as compromised and changed at once",
    ],
  },
};

export const projects: Project[] = fr.map((p) => ({ ...p, ...(en[p.slug] ?? {}) }));
