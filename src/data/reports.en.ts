// English version of reports.ts: same reports, translated text.
import { reports as fr, type Report } from "./reports";

type Text = Omit<Report, "slug" | "id" | "severity">;

const en: Record<string, Text> = {
  "ir-001-mode-promiscuite": {
    title: "16 level-10 \"promiscuous mode\" alerts: an attacker sniffing the network?",
    date: "15 December 2026",
    verdict: "False positive: site deployments",
    tags: ["Wazuh 80710", "auditd", "Docker", "CI correlation", "Tuning"],
    summary:
      "Sixteen level-10 alerts, the most severe of the day, report a network interface switched to promiscuous mode. Every one of them lands exactly when my CI deploys the site: Docker recreates the container and plugs in a new virtual interface. Verdict: false positive. The fix: a local rule that silences it without blinding the detection of real sniffing.",
    context:
      "An interface in promiscuous mode accepts every packet passing by, not only those addressed to it. That is what a sniffing tool like tcpdump does: MITRE classifies it as T1040 (Network Sniffing). On a web server it is not supposed to happen, hence Wazuh's level 10.",
    timeline: [
      { t: "05:15", e: "SSH login (×3), first sudo of the account (5403), 2 × 80710 alerts, session closed 15 s later" },
      { t: "07:24", e: "Same sequence: SSH, sudo to root, 2 × 80710 alerts, logout" },
      { t: "19:03 → 20:41", e: "The same sequence six times, a few minutes apart" },
      { t: "Total", e: "8 identical sequences, 16 × 80710 alerts, 0 suspicious action between login and logout" },
      { t: "22:02 / 22:06", e: "Rule 100100 in place: two deployments, 4 alerts classified at level 3, no new level-10 alert" },
    ],
    investigation: [
      {
        q: "Is it a real human session?",
        a: "No. Each sequence lasts about 15 seconds and follows exactly the same order: key authentication, sudo to root, promiscuous interface, logout. A human does not do the same thing eight times to the second.",
      },
      {
        q: "Who is logging in?",
        a: "I compared the times with portfolio-site's GitHub Actions history (in UTC, so one hour earlier). All 8 sequences land 2 to 3 minutes after a CI run starts: 04:13, 06:21 (daily rebuild), 18:01, 18:05, 18:45, 18:57, 19:07 and 19:39 UTC. It is the deployment job, logging in with the deploy account.",
      },
      {
        q: "Why a sudo to root?",
        a: "By design: the deploy key is restricted by a forced command. It can only run one script, deploy-site, through sudo. That script verifies the image signature, then recreates the container.",
      },
      {
        q: "Why promiscuous mode?",
        a: "When Docker recreates the container, it creates a virtual interface (veth) and attaches it to its network bridge. The kernel then switches that interface to promiscuous mode, which is normal for a bridge port, and kernel auditing reports it. There are two events per deployment: the new container's interface arriving and the old one leaving. An alert's details confirm it: dev=vethde59307, and the originating program is comm=\"dockerd\" (/usr/bin/dockerd).",
      },
      {
        q: "Should the rule simply be disabled?",
        a: "No. Real sniffing on the public interface or on the SOC tunnel must stay a level-10 alert. I only lower the level for interfaces whose name starts with veth, that is, Docker's.",
      },
    ],
    mitre: [{ id: "T1040", name: "Network Sniffing", note: "Technique targeted by rule 80710, ruled out here" }],
    actions: [
      "Done: local rule 100100 on the manager, child of 80710, level 3 if the interface is named veth*, level 10 kept for all others",
      "Verified live: deployment rerun, alerts went from 10 to 3, detection kept for other interfaces",
      "Next step: a rule correlating deployments (deploy account login, then sudo deploy-site) to label them automatically",
    ],
    lesson:
      "A severe alert is not necessarily an incident: it has to be linked to what was really happening at that moment. And a false positive is tuned surgically, without disabling the detection.",
  },
  "ir-002-bots-ssh": {
    title: "33 SSH attempts in one day: the Internet's background noise",
    date: "15 December 2026",
    verdict: "Background noise: controls effective",
    tags: ["Wazuh 5718", "Wazuh 5710", "sshd", "fail2ban", "Brute force"],
    summary:
      "In one day, bots tried 33 times to get in over SSH: root logins, made-up accounts, abruptly dropped connections. None succeeded, and none stood a chance: the server only accepts keys, and only for one specific account. Every successful login of the day was mine or my CI's.",
    context:
      "Every public IP address is constantly scanned by bots trying common credentials. The server only accepts key authentication, root is forbidden, and fail2ban bans addresses that insist.",
    timeline: [
      { t: "05:16", e: "First attempt, 5 minutes after the agent was installed" },
      { t: "05:16 → 19:17", e: "14 logins with a denied account (5718), 5 with a non-existent account (5710), 14 dropped connections (5740/5762)" },
      { t: "Pace", e: "One to three attempts per hour, never in bursts: broad scans, not a targeted attack" },
      { t: "Outcome", e: "0 successful authentication by a third party, 0 correlated brute-force alert (5712/5720)" },
    ],
    investigation: [
      {
        q: "Did any of these attempts succeed?",
        a: "No. The day's 25 successful authentications all match known events: 24 to the 8 deployments (see IR-001) and 1 to my Ansible run while installing the agent.",
      },
      {
        q: "What are these bots after?",
        a: "\"Denied account\" means they try an account that exists but may not log in over SSH, typically root. \"Non-existent account\" gives away a dictionary of common names. Dropped connections come from scanners that grab the SSH banner and hang up.",
      },
      {
        q: "Is it a targeted attack?",
        a: "Nothing suggests it: few attempts, spread over the day, with generic names. A targeted attack would aim at my real admin account, keep insisting, or go through the website.",
      },
      {
        q: "Why so few attempts?",
        a: "fail2ban cuts off insisting addresses, so Wazuh only sees each bot's first tries. Without password authentication, those tries are doomed anyway.",
      },
    ],
    mitre: [
      { id: "T1110.001", name: "Brute Force: Password Guessing", note: "root and common account names" },
      { id: "T1595", name: "Active Scanning", note: "Connections opened then dropped to read the banner" },
    ],
    actions: [
      "No emergency action: the controls worked",
      "Monitor the real alarm signal: a successful login outside the expected accounts and hours",
      "Add fail2ban ban logs to a Wazuh dashboard to see what the barrier stops before the SIEM",
    ],
    lesson:
      "Recognising noise is half of an analyst's job. What matters here is not that someone knocks on the door, but checking that no door opened.",
  },
  "ir-003-audit-cis": {
    title: "CIS Debian 13 audit: 50% compliance, and why that number lies a little",
    date: "15 December 2026",
    verdict: "Compliance gaps: action plan",
    tags: ["Wazuh SCA", "CIS Benchmark", "Hardening", "Risk management"],
    summary:
      "On connecting, the agent screened the server against the CIS Debian 13 benchmark: 100 checks passed, 99 failed and 8 not applicable, i.e. 50%. Some failures do not apply to my architecture, others are an accepted and documented risk. What remains is a real list of fixes, which I rank by priority.",
    context:
      "The CIS Benchmark is a recognised hardening standard. Wazuh's SCA module checks it automatically. It is an audit tool: its score is a starting point, not a verdict.",
    timeline: [
      { t: "05:11", e: "Agent connected, SCA audit launched right away" },
      { t: "Result", e: "100 passed (19008), 99 failed (19007), 8 not applicable (19009)" },
      { t: "23:43", e: "After the cis role: 131 passed, 68 failed, 8 not applicable, i.e. 65% (+15 points)" },
      { t: "Already compliant", e: "Root forbidden over SSH, no empty password, SSH ciphers and MACs, active nftables firewall, no unneeded service" },
    ],
    investigation: [
      {
        q: "Are all failures real problems?",
        a: "No. The benchmark offers three firewalls to choose from (ufw, nftables or iptables) and checks all three: I use nftables, so the ufw and iptables checks fail mechanically. These are not vulnerabilities.",
      },
      {
        q: "Which ones do I knowingly accept?",
        a: "Separate partitions for /var, /home or /tmp: a single-disk VPS does not have them, and recreating them costs more than it brings. Password policies (length, expiry, history): no account logs in with a password, only keys are accepted. The bootloader password: only the hosting provider has console access.",
      },
      {
        q: "What about passwordless sudo?",
        a: "It is a real gap (\"users must provide password for privilege escalation\"). It is offset by an SSH key protected by a passphrase and by every sudo being logged in Wazuh, but I keep it as a risk to reduce.",
      },
      {
        q: "What deserves fixing?",
        a: "Audit logging: auditd does run (the IR-001 alert comes from its log), but the installation check fails and its CIS rules (sudoers, kernel modules, user changes) are missing. Next, file integrity with AIDE, then a few SSH settings (MaxStartups, DisableForwarding, banner) and su restricted to a group.",
      },
    ],
    mitre: [
      { id: "M1028", name: "Operating System Configuration", note: "ATT&CK mitigation covered by CIS hardening" },
      { id: "M1047", name: "Audit", note: "Today's weakest point: auditd and its rules" },
    ],
    actions: [
      "Done (infra-vps cis role): CIS audit rules, including a dedicated rule for log deletion (T1070.002)",
      "Done: AIDE integrity baseline and daily check (dailyaidecheck)",
      "Done: sudo logged to /var/log/sudo.log, su restricted to an empty group, MaxStartups, DisableForwarding, banners without system information, cron at 700, /dev/shm noexec",
      "Done: accepted risks documented in docs/cis-risques-acceptes.md in the infra-vps repository",
      "Applied on the server (0 failures) and audit rerun: 50% → 65%. The 68 remaining failures are mostly the accepted, documented risks",
    ],
    lesson:
      "A compliance score is read line by line. Blindly fixing to push the number up can break a server; ignoring the number misses real holes. The right answer: triage, accept in writing, fix the rest.",
  },
  "ir-004-connexions-root": {
    title: "My own dashboard shows \"4 intrusions\": investigation",
    date: "15 December 2026",
    verdict: "False positive: server installation",
    tags: ["sshd", "journalctl", "T1078", "Key fingerprint", "Tuning"],
    summary:
      "The first reading of this site's threat panel shows 4 successful logins with an account other than my admin or the CI. I find them in the SSH log: 4 root logins, made with my own key, from my own address, while installing the server, just before Ansible closed root. Verdict: false positive, and a chance to fix an over-alarming word.",
    context:
      "The panel counts every successful SSH login over 24 hours whose account is neither yusei (admin) nor deploy (CI). On this server root is forbidden over SSH, so a root login should be impossible today.",
    timeline: [
      { t: "01:23 → 01:50", e: "4 root logins accepted by key, from my personal address (server just created)" },
      { t: "01:54", e: "First yusei login, with exactly the same key: Ansible created the admin, tested it, then removed root's keys" },
      { t: "Afterwards", e: "No more root logins; only yusei (me) and deploy (GitHub runners, always the same ci-deploy key)" },
      { t: "23:43", e: "First panel reading: \"4 intrusions\" shown in red on the site" },
      { t: "23:59", e: "Investigation in journalctl, verdict, label changed to \"unexpected logins\"" },
    ],
    investigation: [
      {
        q: "Which logins are counted?",
        a: "journalctl -u ssh --since -24h | grep Accepted. Four \"Accepted publickey for root\" lines, all between 01:23 and 01:50, then never again.",
      },
      {
        q: "Was it really me?",
        a: "Yes, two independent proofs. The source address is my personal address, the one of all my yusei logins. And the key fingerprint (SHA256:RRgN…) matches my yusei logins: it is my key, protected by a passphrase.",
      },
      {
        q: "Why was root logging in?",
        a: "That is the bootstrap: on a fresh VPS only root exists. The first Ansible run goes in as root, creates the admin, tests it, then removes root's keys. The last root login (01:50) comes 4 minutes before the first yusei login (01:54).",
      },
      {
        q: "And the deploy logins from all different addresses?",
        a: "Those are GitHub Actions hosted runners, whose address changes on every run. What does not change is the ci-deploy key fingerprint, and the forced command: that key can only run deploy-site.",
      },
      {
        q: "Can root still get in?",
        a: "No: PermitRootLogin no, no authorised key for root, and the infra-vps CI attempts a root login on every push to prove it fails.",
      },
    ],
    mitre: [{ id: "T1078", name: "Valid Accounts", note: "Login with a legitimate account: ruled out, it was the administrator" }],
    actions: [
      "Red \"intrusions\" label replaced by orange \"unexpected logins\": an alert is something to analyse, not a confirmed incident",
      "No action on the server: root is already closed, and the counter drops to 0 once these logins leave the 24-hour window",
      "Next step: also publish the time of the last unexpected login, so a visitor immediately sees it is old",
    ],
    lesson:
      "A dashboard is a detector like any other: it can be wrong, and its words matter. Check the source (address, key fingerprint, timeline) before concluding, and pick a vocabulary that does not cry incident before the investigation.",
  },
  "ir-005-scan-reseau-homelab": {
    title: "Scenario S1: I scan my own victim. What does my SOC see?",
    date: "16 December 2026",
    verdict: "Exercise: blind spot found, then closed",
    tags: ["Homelab", "Purple team", "nmap", "T1046", "wazuh-logtest", "Custom rule"],
    summary:
      "First attack scenario in my homelab: from a Kali machine, I scan a deliberately vulnerable web server (DVWA), isolated behind the Proxmox firewall and monitored by Wazuh. The scan succeeds in 11 seconds. On the defence side, Wazuh raises only 4 unrelated level-5 alerts, and nothing at all for SSH. I write two detection rules and replay the attack: this time a level-10 alert names the scanner.",
    context:
      "Before attacking, an adversary takes inventory: which doors are open, which software runs behind them, in which version. MITRE ATT&CK calls it T1046 (Network Service Discovery). It is often the first visible trace of an attack, so a good place to catch it early. The lab: a Kali attacker on my network, a DVWA victim in an isolated zone that can only talk to the attacker and the SIEM, nothing else.",
    timeline: [
      { t: "00:49:09", e: "Kali runs nmap -sS -sV against the victim's 1,000 most common ports" },
      { t: "00:49:13", e: "SSH logs \"Connection closed\": nmap read the OpenSSH banner and hung up" },
      { t: "00:49:19", e: "Scan done: 2 open ports (SSH OpenSSH 10.0, HTTP Apache 2.4.72), versions identified" },
      { t: "00:49:21", e: "Wazuh: 4 × 31101 \"Web server 400 error code\", level 5, unrelated to each other" },
      { t: "00:52", e: "Analysis: Apache logs read twice (config mistake, fixed), SSH classified level 0" },
      { t: "00:55", e: "Rules 100110 and 100111 added on the manager" },
      { t: "00:56:33", e: "Attack replayed: 100111 flags the SSH probe (level 3)" },
      { t: "00:56:39", e: "100110 fires: \"Probable web scan: burst of 4xx errors from [Kali IP]\", level 10" },
    ],
    investigation: [
      {
        q: "What did Wazuh see on the first run?",
        a: "Only the version detection phase (-sV): nmap sends Apache deliberately odd requests to guess its version, Apache answers 400, and each answer becomes a level-5 31101 alert. Four isolated medium alerts: in a real SOC, they go unnoticed.",
      },
      {
        q: "Why nothing about the port scan itself?",
        a: "A SYN scan knocks on 1,000 doors without ever coming in: no service writes it to a log. A SIEM that reads logs cannot see it. That needs a network sensor (Suricata or Zeek): recorded as a limitation.",
      },
      {
        q: "And SSH? My first hypothesis was wrong",
        a: "The line was in the log (sshd-session: Connection closed by [Kali IP]). I first thought OpenSSH 10, which now logs as sshd-session, was not recognised by Wazuh. wazuh-logtest proved me wrong: the line is decoded, the IP extracted, then classified by rule 5722 at level 0, meaning \"normal, show nothing\". Not a bug, a tuning choice.",
      },
      {
        q: "Were the 4 alerts really 4 requests?",
        a: "Not sure: re-reading the agent config, I found the Apache logs declared twice (once automatically at install, once by me). Each line was sent twice. I removed the duplicate before replaying the attack, to measure on clean data.",
      },
      {
        q: "How to detect the scan without drowning the analyst?",
        a: "By correlating rather than raising each event's level. 100110: at least 4 web errors from the same IP within 30 seconds is a scanner, not a lost visitor, so level 10. 100111: an SSH connection closed without authentication goes from 0 to 3, visible as a clue but without noise. On the second run nmap caused exactly 4 errors: the rule fired, with zero margin.",
      },
    ],
    mitre: [
      { id: "T1046", name: "Network Service Discovery", note: "Port and version scan: detected at the application layer after tuning" },
    ],
    actions: [
      "Done: rule 100110 (correlation, level 10) and 100111 (SSH probe, level 3) on the manager, verified by replaying the attack",
      "Done: duplicate Apache collection removed from the agent config",
      "Done: Kali clock set to Paris time to align the timeline with the SIEM",
      "Accepted limitation: a slow or ports-only scan (no -sV) stays invisible; the 4-error threshold is only just reached",
      "Next: Suricata network sensor on the victims' bridge, then a rule linking 100111 and 100110 from the same IP",
    ],
    lesson:
      "A SIEM only sees what you make it read, and classifies a lot as \"normal\". Replaying an attack against yourself is the only way to know what you really miss. And a hypothesis gets tested (wazuh-logtest) before it is written into a report.",
  },
};

export const reports: Report[] = fr.map((r) => ({ ...r, ...(en[r.slug] ?? {}) }));

export const severityLabel: Record<Report["severity"], string> = { info: "info", faible: "low", moyenne: "medium", "élevée": "high" };
