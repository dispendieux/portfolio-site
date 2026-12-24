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
  "ir-006-force-brute-ssh-homelab": {
    title: "Scenario S2: SSH brute force, from attempt to compromise",
    date: "16 December 2026",
    verdict: "Exercise: full attack chain detected",
    tags: ["Homelab", "Purple team", "hydra", "T1110.001", "Correlation", "Custom rule"],
    summary:
      "Second scenario: from Kali, I brute-force the weak \"stagiaire\" account on the DVWA victim, and I succeed. The most ordinary attack on the Internet, but the detection reveals a subtle trap: my compromise alert depended on another alert that completed too late. I fix the dependency order and get the full chain: brute force (level 10), then confirmed compromise (level 12).",
    context:
      "Brute force means trying one password after another until one works. MITRE classifies it as T1110.001 (Password Guessing). I have already seen it for real on my production server (IR-002), where it always fails. Here I deliberately create a victim with a weak password to observe what happens when the attack succeeds, and to check that my SOC can link the repeated failures to the takeover.",
    timeline: [
      { t: "01:07:56", e: "Kali launches hydra against stagiaire@victim, 6 passwords (5 wrong + the real one)" },
      { t: "01:08:01", e: "hydra finds the password. Wazuh: a burst of failures (5760, 5503, 5557), all level 5 and isolated" },
      { t: "01:10", e: "Finding: the built-in brute-force alert (5712) needs 8 failures, hydra made only 6. Nothing fires" },
      { t: "01:11", e: "Rules 100112 (brute force, 5 failures / 60 s) and 100113 (compromise) added, attack replayed" },
      { t: "01:11:27 → 01:11:29", e: "100112 fires (level 10), but 100113 does not: the success (01:11:27) comes 2 s before alert 100112 (01:11:29)" },
      { t: "01:13", e: "100113 fixed: it relies on the raw failures (5760), not on 100112. Attack replayed" },
      { t: "01:13:53", e: "100113 fires: \"COMPROMISE: successful login after brute force\", level 12" },
    ],
    investigation: [
      {
        q: "Why did the built-in alert say nothing?",
        a: "Wazuh's rule 5712 (SSH brute force) waits for 8 close failures from the same source. My test produced only 6. As with the scan in scenario S1, the out-of-the-box detection misses a small attack: that is why you write rules fitted to your own context.",
      },
      {
        q: "How to detect without waiting for 8 failures?",
        a: "Rule 100112: 5 failures (5760) from the same IP within 60 seconds = brute force, level 10. A lower threshold catches the attack earlier, at the cost of a slightly higher false-positive risk, to be watched.",
      },
      {
        q: "Why did the compromise alert fail at first?",
        a: "That is today's lesson. I had made 100113 (compromise) depend on 100112 (brute force). But hydra succeeds on the last try: the successful login (5715) is recorded 2 seconds BEFORE the 100112 correlation completes. At the moment of success, the expected parent did not exist yet, so nothing fired.",
      },
      {
        q: "What is the fix?",
        a: "Make 100113 depend on raw events, not on another correlation. New version: \"a successful login (5715) while there were at least 5 failures (5760) from the same IP in the last 2 minutes\". The failures always come before the success: the ordering now works in my favour, and the alert fires reliably at level 12.",
      },
      {
        q: "What makes alert 100113 valuable?",
        a: "It does not report an attempt, but a success: the attacker got in. That is the kind of alert that should wake an analyst at night, whereas a thousand failures a day deserve only a dashboard. Telling noise from real incident is the whole job.",
      },
    ],
    mitre: [
      { id: "T1110.001", name: "Password Guessing", note: "Brute force then successful login: chain detected end to end" },
    ],
    actions: [
      "Done: rule 100112 (5 failures / 60 s, level 10) and 100113 (success after brute force, level 12), verified by replaying the attack",
      "Fixed: 100113 relies on raw events (5760), not on the 100112 correlation, because of event arrival order",
      "Possible hardening on the victim (outside the exercise): fail2ban, mandatory SSH key, strong password, filtered port, as on my production server",
      "Next: add an active response (automatic IP ban at level 10) to move from detection to reaction",
    ],
    lesson:
      "A correlation rule depends on when each alert completes, not only on their logic. When an attack succeeds on its last try, the success can precede the alert meant to explain it. Rely on raw facts, and always verify by replaying.",
  },
  "ir-007-web-shell-homelab": {
    title: "Scenario S3: a web shell, the successful attack that makes no noise",
    date: "16 December 2026",
    verdict: "Exercise: critical blind spot closed",
    tags: ["Homelab", "Purple team", "Web shell", "T1505.003", "pcre2", "Custom rule"],
    summary:
      "Third scenario: from Kali, I exploit a poorly protected DVWA upload form to drop a PHP backdoor, then run commands on the victim remotely. The attack succeeds and, on the defence side, Wazuh says nothing at all: every call returns \"200 OK\". This is the most dangerous blind spot, because a successful attack is quieter than a failed scan. I write a rule, hit two traps in Wazuh's engine, then get a level-12 alert.",
    context:
      "A web shell is a small script dropped on a web server that runs the commands the attacker sends in the URL. MITRE classifies it as T1505.003 (Server Software Component: Web Shell), under Persistence: once placed, it offers lasting access. Here DVWA accepts any file when its security is set to \"low\"; I drop a one-line script.",
    timeline: [
      { t: "01:34:14", e: "shell.php dropped via DVWA's File Upload form (security low). Message: \"successfully uploaded\"" },
      { t: "01:34:19", e: "Remote execution: id -> www-data, whoami -> www-data, cat /etc/passwd -> account list. The attack succeeds" },
      { t: "01:38", e: "On Wazuh: no alert about the web shell. The \"200 OK\" requests slip under the radar" },
      { t: "01:41", e: "wazuh-logtest confirms: the url field is decoded, but the request lands on rule 31100 (level 0, silent)" },
      { t: "01:42 -> 01:44", e: "Rule 100120 added: first try fails (OS_Regex \\S unsupported), second fails (the url field uses OS_Match), fixed with pcre2" },
      { t: "01:45:07", e: "Attack replayed: alert 100120 \"Web shell: PHP executed in an upload folder\", level 12" },
    ],
    investigation: [
      {
        q: "Why does the successful attack trigger nothing?",
        a: "Because it looks normal. Calling a page that exists returns \"200 OK\", and a server does not alarm about working. Wazuh classifies it as rule 31100, level 0: logged but not shown. That is the web shell paradox: the failed scan makes noise (4xx errors), the successful execution makes none.",
      },
      {
        q: "What is the right detection logic?",
        a: "The uploads/ folder should only hold images. A .php file executing in it has no legitimate reason to exist: it must be a backdoor. My rule 100120 therefore flags any request to a .php located in an upload folder, whatever the response code.",
      },
      {
        q: "First failure: why didn't \\S work?",
        a: "I wrote uploads/\\S+.php thinking of classic regex. But Wazuh's engine (OS_Regex) does not handle \\S (anything but a space) the same way. The expression never matched. wazuh-logtest showed me: the rule stayed on 31100.",
      },
      {
        q: "Second failure: why wasn't \\w enough?",
        a: "The real trap. In a Wazuh rule, the url field does not use OS_Regex by default, but OS_Match, a simpler engine that understands neither \\w nor +. It was literally looking for the string \"uploads/\\w+.php\", which was absent. The fix: force a real expression engine with the attribute type=\"pcre2\", then write uploads/.+\\.php.",
      },
      {
        q: "How did I validate without attacking every time?",
        a: "With wazuh-logtest: I feed it a typical access line and read the rule that comes out. I fixed my expression twice in seconds, without replaying the upload. Then a single real attack confirmed the level-12 100120 alert.",
      },
    ],
    mitre: [
      { id: "T1505.003", name: "Web Shell", note: "Dropping and running a PHP backdoor: detected after tuning" },
    ],
    actions: [
      "Done: rule 100120 (request to a .php in an upload folder, pcre2, level 12), verified with logtest then by replaying the attack",
      "Fix on the victim (outside the exercise): forbid PHP execution in uploads/ on the web server, and validate the real type of uploaded files",
      "Next: also watch for a new .php appearing via file integrity monitoring (FIM) on the uploads/ folder, to catch the drop even without execution",
      "Next: extend the rule to other executable extensions (.phtml, .php5) and double extensions (shell.php.png)",
    ],
    lesson:
      "Successful attacks are often the quietest: a detector tuned on errors misses what works. And every expression engine has its own rules: what is true in classic regex can be false in Wazuh. Always test your expression before trusting it.",
  },
  "ir-008-injection-sql-homelab": {
    title: "Scenario S4: SQL injection, this time Wazuh sees the attack on its own",
    date: "16 December 2026",
    verdict: "Exercise: detected natively, then prioritised",
    tags: ["Homelab", "Purple team", "SQL injection", "T1190", "Built-in rules", "Tuning"],
    summary:
      "Fourth scenario: from Kali, I inject SQL into a DVWA field to force the database to hand over data. Sharp contrast with the earlier scenarios: this time Wazuh's shipped rules detect the attack on their own, and even flag that it succeeded (code 200). The only flaw: level 6, too quiet for a password theft. I add a rule that raises a successful web attack to level 10.",
    context:
      "A SQL injection slips code into a database query through a poorly filtered field. MITRE files it under T1190 (Exploit Public-Facing Application). On my production site this technique is prevented upstream (static site with no database, strict CSP, ZAP test on every deploy). Here I deliberately attack a vulnerable application to observe detection, not prevention.",
    timeline: [
      { t: "20:21:13", e: "Two injections from Kali: 1' OR '1'='1 (bypass) and UNION SELECT user,password FROM users (data theft). Code 200" },
      { t: "20:21:15", e: "Wazuh detects on its own: built-in rule 31106 \"A web attack returned code 200 (success)\", level 6" },
      { t: "20:24", e: "Finding: the signature is recognised, but level 6 is too low for an attack that succeeds in stealing data" },
      { t: "20:25", e: "Rule 100130 added: a successful web attack (31106) is raised to level 10" },
      { t: "20:26:37", e: "Injection replayed: 31106 (level 6) then 100130 \"Successful web attack: probable SQL injection\", level 10" },
    ],
    investigation: [
      {
        q: "Why does Wazuh detect it on its own this time?",
        a: "Because SQL injections have very well-known signatures (quotes, UNION SELECT, OR 1=1...). Wazuh ships with web rules that spot them in the URL. Yesterday's web shell looked like a normal request: no signature, so no native detection. That is the difference between a noisy attack and a stealthy one.",
      },
      {
        q: "What exactly does rule 31106 mean?",
        a: "It is a native correlation rule: a web attack signature (injection, XSS...) followed by a \"200 OK\" response. In other words, the attack was not merely attempted, it succeeded. That is valuable: a blocked attempt (403/404) is less urgent than an attack returning data.",
      },
      {
        q: "Why add a rule if Wazuh already detects it?",
        a: "Because detecting is not enough: you must prioritise. Level 6 drowns in the dashboard. A successful SQL injection must stand out. As in my other scenarios, I treat an attack's success as its own event: rule 100130 raises it to level 10.",
      },
      {
        q: "Is it the same logic as for brute force?",
        a: "Yes, it is a thread running through my custom rules: tell the attempt from the success. SSH login after brute force (level 12), web shell executed (level 12), SQL injection succeeded (level 10). A SOC flooded with attempts must save its strong alerts for what actually worked.",
      },
    ],
    mitre: [
      { id: "T1190", name: "Exploit Public-Facing Application", note: "SQL injection: detected natively, priority raised; prevented in production" },
    ],
    actions: [
      "Done: rule 100130 (successful web attack -> level 10), verified by replaying the injection",
      "Positive finding: Wazuh's built-in rules cover known web signatures (SQLi, XSS), unlike the web shell which needs a custom rule",
      "Fix on the victim (outside the exercise): prepared (parameterised) queries, least-privilege database account, web application firewall (WAF)",
      "Next: correlate a successful injection (100130) with a spike in response volume, a sign of mass data extraction",
    ],
    lesson:
      "Not all attacks are equal before detection: the best-known are caught out of the box, the stealthiest demand custom rules. And detecting is only half the job: you still have to prioritise so the alert that matters does not drown.",
  },
  "ir-009-xss-homelab": {
    title: "Scenario S5: XSS, and a rule that already covers a whole family of attacks",
    date: "16 December 2026",
    verdict: "Exercise: covered by an existing rule",
    tags: ["Homelab", "Purple team", "XSS", "T1059.007", "Reuse", "Tuning"],
    summary:
      "Fifth scenario: I inject browser-side code (XSS) into DVWA, including a variant that steals a victim's session cookie. Nice surprise on the defence side: the custom rule written for SQL injection (100130) caught the XSS with no change. The signature differs, but the logic is the same: a web attack that succeeds. I take the chance to fix the rule's label, too focused on SQL.",
    context:
      "Cross-Site Scripting (XSS) injects code that will run in another person's browser: session theft, actions in their name, redirection. MITRE ties it to T1059.007 (Command and Scripting Interpreter: JavaScript). Like SQL injection, it is an attack on an exposed application, with a recognisable signature (a script tag in the URL).",
    timeline: [
      { t: "20:44:17", e: "Two XSS from Kali: a simple one (alert) and a cookie theft that sends the session to the attacker. Code 200" },
      { t: "20:44:17 -> 20:44:19", e: "Wazuh: XSS signature recognised (31105), attack succeeded (31106), then my rule 100130 at level 10, twice" },
      { t: "20:50", e: "Finding: 100130 worked, but its label says \"SQL injection\" while this is XSS. To be fixed" },
      { t: "20:52", e: "100130's label broadened: \"successful web attack (SQL injection or XSS)\", to match everything the rule covers" },
    ],
    investigation: [
      {
        q: "Why didn't I have to write a new rule?",
        a: "Because my rule 100130 does not target a specific attack, but an outcome: a web attack (whatever it is) returning \"200 OK\". Wazuh natively recognises SQLi and XSS signatures (rules 31103 and 31105) and groups them when they succeed (31106). My rule relies on that grouping: it therefore covers the whole family of known web injections at once.",
      },
      {
        q: "What does that teach me about rule design?",
        a: "That a good rule targets a behaviour, not a signature. Had I written \"detect UNION SELECT\", I would need one rule per attack. By targeting \"a web attack that succeeds\", a single rule covers SQLi, XSS and the next ones. Fewer rules, fewer blind spots, less maintenance.",
      },
      {
        q: "Did the cookie theft really work?",
        a: "In this test, no: I was both attacker and victim, and no third-party browser loaded the trapped page. But detection does not depend on that: Wazuh sees the injection as soon as it is served. That is the value of watching the server rather than waiting for a victim to fall into the trap.",
      },
      {
        q: "What did I fix?",
        a: "Only the alert text. The rule did catch the XSS, but displayed \"probable SQL injection\", which would mislead an analyst. I broadened it to \"successful web attack (SQL injection or XSS)\". An alert must describe what it sees, without over-interpreting.",
      },
    ],
    mitre: [
      { id: "T1059.007", name: "JavaScript", note: "Reflected XSS, including a cookie theft: caught by the successful-web-attack rule 100130" },
    ],
    actions: [
      "Finding: XSS is covered by the existing rule 100130, with no change in logic",
      "Done: 100130's label broadened (\"SQL injection or XSS\") to faithfully describe what the rule detects",
      "Fix on the victim (outside the exercise): escape output, Content-Security-Policy header, session cookie set HttpOnly (unreadable by script)",
      "Next: a dedicated rule for stored (persistent) XSS, more severe because it hits every visitor without a new action from the attacker",
    ],
    lesson:
      "The best rules target a behaviour, not a signature: \"a web attack that succeeds\" covers a whole family at once, where one rule per payload multiplies work and gaps. And an alert must announce only what it actually saw.",
  },
  "ir-010-inclusion-fichier-homelab": {
    title: "Scenario S6: directory traversal, and an alert that lied about itself",
    date: "16 December 2026",
    verdict: "Exercise: detected, then label made honest",
    tags: ["Homelab", "Purple team", "LFI", "Directory traversal", "T1083", "Tuning"],
    summary:
      "Sixth and last web scenario: I force DVWA to read system files through its page parameter (../../etc/passwd). The attack is detected by the native rules and raised to level 10 by my custom rule. But the alert reads \"SQL injection or XSS\" while this is a file inclusion: my rule was too talkative. I fix its label so it only describes what it truly knows.",
    context:
      "Local file inclusion (LFI) and directory traversal abuse a parameter that names a file. By writing ../../../../etc/passwd, the attacker climbs the tree and reads files outside the site: accounts, configuration, logs, sometimes secrets. MITRE classifies it as T1083 (File and Directory Discovery). The ../ signature is known, hence detectable.",
    timeline: [
      { t: "20:55:00", e: "Three attempts from Kali: absolute path /etc/passwd, traversal ../../etc/passwd, and bypass ....//....// . Code 200" },
      { t: "20:55:01", e: "Wazuh detects: successful web attack signature (31106), raised to level 10 by my rule 100130" },
      { t: "20:56", e: "Problem spotted: the alert says \"SQL injection or XSS\" while this is a file inclusion. The label is wrong" },
      { t: "20:58", e: "100130's label made generic: \"Successful web attack (code 200)\", without guessing the type" },
    ],
    investigation: [
      {
        q: "Was the attack detected?",
        a: "Yes. All three attempts contained known signatures (/etc/passwd, ../) that Wazuh's native web rules spot. The \"successful web attack\" correlation (31106) fired, and my rule 100130 raised it to level 10, as for SQL and XSS. The detection part works.",
      },
      {
        q: "So what was the problem?",
        a: "The alert's text. My rule 100130 relies on 31106, which groups ALL successful web attacks: SQL injection, XSS, but also directory traversal. I had written a \"SQL injection or XSS\" label thinking I only had those two cases. The traversal revealed my mistake: the alert announced the wrong attack type.",
      },
      {
        q: "Why does that matter for an analyst?",
        a: "Because an alert is read under pressure. If it says \"SQL injection\" when it is a read of system files, the analyst goes down the wrong path, searches the database instead of the files, and loses time. An alert must be reliable, even when vague: better \"successful web attack\" (true but broad) than \"SQL injection\" (precise but false).",
      },
      {
        q: "What is the fix?",
        a: "Make the label generic: \"Successful web attack (code 200)\". The exact type stays available in the raw event and in the native rule that matched. The correlation rule states what it knows (a web attack succeeded), without over-interpreting the signature.",
      },
    ],
    mitre: [
      { id: "T1083", name: "File and Directory Discovery", note: "Directory traversal to /etc/passwd: caught by the successful-web-attack rule 100130" },
    ],
    actions: [
      "Finding: file inclusion is covered by the native rules + my rule 100130, with no new logic",
      "Done: 100130's label made generic (\"Successful web attack (code 200)\"), faithful to the three detected types (SQLi, XSS, traversal)",
      "Fix on the victim (outside the exercise): allow only a whitelist of pages, forbid ../, disable remote file inclusion",
      "Web wrap-up: six scenarios (scan, brute force, web shell, SQLi, XSS, traversal), five custom rules and a validated native detection",
    ],
    lesson:
      "A vague but true alert beats a precise but false one: the latter sends the analyst down the wrong path. When a rule fires on a family of attacks, its message must stay at the level of what it actually knows.",
  },
  "ir-011-powershell-encode-homelab": {
    title: "Windows scenario: encoded PowerShell, and a sensor that changes everything",
    date: "16 December 2026",
    verdict: "Exercise: natively detected (level 12)",
    tags: ["Homelab", "Purple team", "Windows", "Sysmon", "PowerShell", "T1059.001"],
    summary:
      "First Windows scenario. I stand up a Windows 10 victim in the isolated zone, instrumented with Sysmon and the Wazuh agent, then run a Base64-encoded PowerShell command — the technique attackers use to hide what they do. A surprise after the web phase: here, no need to write a rule. Thanks to Sysmon, which captures the full command line, the SIEM raises a red alert (level 12) on its own, correctly tagged T1059.001.",
    context:
      "PowerShell is Windows' administration tool, and therefore attackers' favourite once inside: it is everywhere, Microsoft-signed, and powerful. To hide their intent they pass the code as Base64 with the -EncodedCommand option: instead of reading \"download and run this malware\", you only see a long gibberish string. MITRE classifies this as T1059.001 (Execution: PowerShell). The defensive problem: without a fine sensor, Windows does not log the command line, and the attack is invisible.",
    timeline: [
      { t: "22:22", e: "Windows 10 victim instrumented: Sysmon (SwiftOnSecurity config) installed, Wazuh agent active and reporting to the SIEM" },
      { t: "22:25:40", e: "On the victim: powershell.exe -NoProfile -ExecutionPolicy Bypass -EncodedCommand <Base64>. The decoded command is benign (a simple print), but the signature is that of a real attack" },
      { t: "22:25:42", e: "Wazuh: rule 92057 level 12, \"powershell executed a Base64-encoded command\", tagged T1059.001 (469 events reported over the window in total)" },
      { t: "22:25:42", e: "Another alert, 92213 level 15 \"executable dropped in a folder used by malware\": triggered by my own tool downloads (msi/exe) in Downloads — to triage" },
    ],
    investigation: [
      {
        q: "Why is the attack detected without a custom rule, unlike the web?",
        a: "Because of the sensor. On the web, Wazuh only saw Apache's logs, which are poor: a scan or a web shell left few traces there, hence my custom rules. On Windows I installed Sysmon, which records every process creation WITH its full command line. So Wazuh receives \"powershell.exe launched with -EncodedCommand <Base64>\", and its (very rich) Windows ruleset recognises the pattern at once. Detection does not depend on the rule, but on the quality of what you observe.",
      },
      {
        q: "What does Sysmon bring, concretely?",
        a: "Sysmon (System Monitor, by Microsoft) is a sensor you add to Windows. Where Windows alone barely says \"a process started\", Sysmon details: which program, which command line, which parent process, which user, which file hash. It is the difference between a security camera off and on. Here, it is what caught the -EncodedCommand (Sysmon event ID 1, process creation).",
      },
      {
        q: "And the level-15 alert, more severe still?",
        a: "Rule 92213 (\"executable dropped in a folder often used by malware\") fired on the files I had just downloaded to build the lab: the Wazuh and Sysmon installers, in Downloads. It is a context false positive: the behaviour (an .exe/.msi in Downloads) is the same as a real malicious drop, only the context differs. Making that call — \"is this my install or an attacker?\" — is precisely the analyst's job.",
      },
      {
        q: "How would I strengthen detection and prevention?",
        a: "Detection: enable PowerShell \"Script Block Logging\", which records the code actually executed (even decoded), and specifically watch for -EncodedCommand / -enc. Prevention on the machine: Constrained Language Mode to rein in PowerShell, and AppLocker or WDAC to allow only known programs. You cut both the attacker's visibility and their room to manoeuvre.",
      },
    ],
    mitre: [
      { id: "T1059.001", name: "PowerShell", note: "Base64-encoded PowerShell command on the Windows victim; Sysmon captures the command line, native detection 92057 (level 12)" },
    ],
    actions: [
      "Done: Windows 10 victim stood up in the isolated zone, instrumented with Sysmon (SwiftOnSecurity config) and the Wazuh agent (active at the SIEM)",
      "Finding: encoded PowerShell is natively detected (rule 92057, level 12, T1059.001) — the sensor's richness makes a custom rule unnecessary here",
      "Triage: the 92213 alert (level 15) came from my own tool downloads in Downloads, not an attacker — a context false positive identified",
      "Hardening on the victim (outside the exercise): Script Block Logging enabled, -EncodedCommand monitoring, Constrained Language Mode, AppLocker/WDAC",
    ],
    lesson:
      "The quality of a detection depends first on the quality of the sensor. The same attack, invisible in poor logs, becomes a red alert as soon as a good sensor (Sysmon) observes the command line — without writing a single rule. The analyst's work then shifts to triage: separating legitimate noise (my installs) from the real signal.",
  },
  "ir-012-creation-compte-admin-homelab": {
    title: "Windows scenario: an attacker gives themselves an admin account",
    date: "16 December 2026",
    verdict: "Exercise: elevation natively detected (level 12)",
    tags: ["Homelab", "Purple team", "Windows", "Persistence", "Admin account", "T1136.001"],
    summary:
      "Second Windows scenario. Once inside, an attacker wants to last: they create their own account and push it to administrator, to keep access even if passwords are changed. I replay exactly that on the victim. Adding the account to the administrators group fires a native red alert (level 12). Along the way, a real field lesson: the command first failed because the group is called \"Administrateurs\" in French, not \"Administrators\".",
    context:
      "Creating a local account and adding it to the administrators is a very common persistence and privilege-escalation technique: the account survives password changes on existing accounts, and often goes unnoticed in a long user list. MITRE classifies the creation as T1136.001 (Create Account: Local Account), and the admin-group addition as account manipulation. On Windows these actions leave clear traces in the security log: event 4720 (account created) and 4732 (member added to a security group).",
    timeline: [
      { t: "22:46:53", e: "On the victim: net user hacker <password> /add. The local account \"hacker\" is created (Windows event 4720)" },
      { t: "22:47", e: "Attempt net localgroup Administrators hacker /add → fails, error 1376: on a French Windows the group is called \"Administrateurs\"" },
      { t: "22:48:46", e: "Clean workaround: Add-LocalGroupMember -SID S-1-5-32-544 (the admin group's SID, identical in every language). hacker becomes administrator (event 4732)" },
      { t: "22:48:48", e: "Wazuh: rule 60154 \"Administrators Group Changed\", level 12. The elevation is caught as a red alert, with the author (yusei) and the added account" },
    ],
    investigation: [
      {
        q: "What exactly did the SIEM see?",
        a: "Security event 4732 \"a member was added to a security-enabled local group\". Wazuh reports it through its native rule 60154 at level 12. The alert detail gives everything needed to investigate: the target group (Builtin\\Administrateurs, SID S-1-5-32-544), the added account (the new \"hacker\"'s SID), and above all WHO did it (the yusei account). That is the full chain: who, what, when.",
      },
      {
        q: "Why is the account creation less visible than the elevation?",
        a: "Because a new account, on its own, is a mundane admin operation (event 4720, low severity). What is abnormal is pushing it to administrator: that is where Wazuh raises level 12. The analyst must correlate the two — an account created THEN made admin right after, outside any legitimate context, is a strong persistence signal. Alone, each is quiet; together, they tell an attack.",
      },
      {
        q: "Is error 1376 just clumsiness?",
        a: "No, it is a real lesson. The net localgroup Administrators command failed because group names are translated: \"Administrators\" in English, \"Administrateurs\" in French. An attacker hard-coding the English name trips on a French host — and it is also a trap for the analyst writing rules. The robust answer: target the SID (S-1-5-32-544), which never changes, whatever the system's language.",
      },
      {
        q: "How to strengthen detection and limit the risk?",
        a: "Specifically monitor events 4720 (account creation) and 4732 (addition to a privileged group), and alert as soon as they chain. On the prevention side: limit who can create accounts and change the administrators group, review the local admins list regularly, and prefer named accounts over shared ones where an intruder hides easily.",
      },
    ],
    mitre: [
      { id: "T1136.001", name: "Create Account: Local Account", note: "Local account \"hacker\" created (net user /add, event 4720)" },
      { id: "T1098", name: "Account Manipulation", note: "Account added to administrators (event 4732): native rule 60154, level 12 (Wazuh tags it T1484)" },
    ],
    actions: [
      "Done: scenario replayed on the victim — local account \"hacker\" created then added to the administrators group via its SID",
      "Finding: the elevation (addition to the admin group) is natively detected by rule 60154 (level 12), with the author and the target account",
      "Field lesson: net localgroup \"Administrators\" fails on a French Windows (error 1376); targeting the SID S-1-5-32-544 is robust whatever the language",
      "Hardening (outside the exercise): alert on the 4720→4732 chain, regular review of local admins, named accounts, least privilege",
      "Cleanup planned: delete the \"hacker\" account at the end of the exercise",
    ],
    lesson:
      "An attack is read in the chain, not the isolated event: a created account is mundane, the same account pushed to administrator right after is a red alert. And always target the stable identifier (the SID) rather than the name, which changes with the language — for attacker and defender alike.",
  },
  "ir-013-persistance-registre-homelab": {
    title: "Windows scenario: persistence via a \"Run\" registry key",
    date: "16 December 2026",
    verdict: "Exercise: natively detected, but quiet (level 6)",
    tags: ["Homelab", "Purple team", "Windows", "Persistence", "Registry", "Sysmon", "T1547.001"],
    summary:
      "Last Windows scenario. To survive a reboot, an attacker writes their code into a \"Run\" registry key: whatever sits there is relaunched at every logon. I simulate it on the victim. Sysmon catches the change and Wazuh detects it (rule 92302, T1547.001) — but only at level 6, far quieter than the two previous scenarios (level 12). A heuristic rule adds a level-10 alert on the written content.",
    context:
      "The registry \"Run\" keys (HKCU and HKLM, ...\\CurrentVersion\\Run) list the programs to launch automatically at each logon. It is a legitimate Windows mechanism (OneDrive is there), but also one of the most used persistence techniques: MITRE classifies it as T1547.001 (Boot or Logon Autostart Execution: Registry Run Keys / Startup Folder). The attacker places a command there — often a hidden PowerShell — that will relaunch forever.",
    timeline: [
      { t: "23:00:26", e: "On the victim: reg add ...\\CurrentVersion\\Run /v Updater /d \"powershell -WindowStyle Hidden -Command ...\". Sysmon records the write (event 13, RegistryValueSet)" },
      { t: "23:00:28", e: "Wazuh: rule 92302 \"Registry entry to be executed on next logon was modified using reg.exe\", level 6, tagged T1547.001" },
      { t: "23:00:28", e: "Second alert, 92041 level 10: a heuristic rule judges the written value \"suspicious\" (Base64-like pattern)" },
      { t: "Contrast", e: "Encoded PowerShell and the admin account reached level 12; here registry persistence stays at level 6, easier to miss" },
    ],
    investigation: [
      {
        q: "How did Wazuh see the change?",
        a: "Thanks to Sysmon, again. Its configuration specifically watches the \"Run\" keys and generates an event 13 (RegistryValueSet) at each write. The alert contains everything: the target key (...\\CurrentVersion\\Run\\Updater), the written value (the hidden PowerShell), the program that made the change (reg.exe) and the user. Without Sysmon, this registry write would have stayed completely invisible.",
      },
      {
        q: "Why only level 6, when this is persistence?",
        a: "Because changing a Run key is also a perfectly legitimate operation: software does it at install time (OneDrive, updates…). Wazuh therefore cannot shout \"attack\" at every write, or it would drown the analyst in false positives. It flags the event at a moderate level (6), leaving the analyst to judge: is the added program known? Is the command a hidden PowerShell? That is the whole point of triage.",
      },
      {
        q: "And the level-10 alert?",
        a: "Rule 92041 analyses the content of the written value and judged it \"Base64-like\", a pattern often tied to obfuscated code. It is a useful but imperfect heuristic: it raises severity on the shape of the data, without certainty. It illustrates a good detection practice — do not stop at the action (a Run key changed), but also inspect what is written.",
      },
      {
        q: "How does an analyst spot this kind of persistence?",
        a: "By watching writes to autostart keys and comparing them against a list of what is normal (allowlisting). An \"Updater\" value that launches a hidden PowerShell has no business being there. Useful tools: Sysinternals autoruns to audit all startup points, and a rule that alerts whenever a Run key points to powershell, cmd, mshta or a script.",
      },
    ],
    mitre: [
      { id: "T1547.001", name: "Boot or Logon Autostart Execution: Registry Run Keys / Startup Folder", note: "HKCU ...\\CurrentVersion\\Run\\Updater key pointing to a hidden PowerShell; Sysmon event 13, native rule 92302 (level 6)" },
    ],
    actions: [
      "Done: persistence simulated via a Run key (reg add), detected by native rule 92302 (level 6, T1547.001) thanks to Sysmon (event 13)",
      "Finding: real but quiet detection (level 6), because changing a Run key is also a legitimate action — the analyst must triage",
      "Observation: the heuristic rule 92041 (level 10) flagged the written value as \"Base64-like\", inspecting the content and not only the action",
      "Hardening (outside the exercise): allowlisting of startup points, regular audit with autoruns, alert if a Run key points to powershell/cmd/mshta",
      "Windows wrap-up: three scenarios (encoded PowerShell, admin account, registry persistence), all natively detected thanks to Sysmon — angles covered: execution, persistence, elevation",
    ],
    lesson:
      "Not all attacks shout the same way: a Run-key persistence, technically mundane because close to a legitimate action, fires only a moderate level. Detection is not enough — it is the analyst's triage, helped by a good sensor (Sysmon), that turns a quiet signal into a handled incident.",
  },
  "ir-014-password-spraying-ad": {
    title: "Active Directory scenario: password spraying across the domain",
    date: "24 December 2026",
    verdict: "Exercise: detected (custom rule 100200, level 10)",
    tags: ["Homelab", "Active Directory", "Purple team", "Wazuh 100200", "4776", "Password spraying", "T1110.003"],
    summary:
      "First scenario on my new domain controller. Password spraying is the opposite of classic brute force: instead of trying a thousand passwords on one account (which locks out fast), the attacker tries a single plausible password across many accounts. From Kali, I test \"Hiver2026!\" against a whole list of corp.lab users. One account gives way (alice.martin). On the SIEM side, each failure shows up as a 4776; my custom rule 100200 correlates \"several different accounts failing in a short window\" and raises a level-10 alert.",
    context:
      "Password spraying (MITRE T1110.003) bypasses account lockout: by trying only one or two passwords per account, the attacker stays below the lockout threshold while sweeping the whole directory. It is one of the first moves of an attacker already on the network who wants a valid account. The detection challenge: each isolated failure is mundane (a user mistypes) — what gives the attack away is the pattern: many different accounts failing almost at once, from a single source.",
    timeline: [
      { t: "T0", e: "From Kali (victims' zone): nxc smb 10.20.0.20 -u users.txt -p 'Hiver2026!' --continue-on-success" },
      { t: "T0", e: "The domain controller validates each credential: success for alice.martin, failure for the others (bob.durand, chloe.petit, svc-sql…)" },
      { t: "T0 + few s", e: "On the DC, each NTLM failure generates a 4776 event (\"credential validation\"), status 0xc000006a, with the targeted account name" },
      { t: "T0 + few s", e: "Wazuh: native rule 60104 (level 5) per failure, then my rule 100200 (level 10) when 3 different accounts fail within 120 s" },
    ],
    investigation: [
      {
        q: "Why 4776 events, and not the expected 4625/4771?",
        a: "That is the trap of this scenario. You expect 4625 (logon failure) or 4771 (Kerberos pre-auth failure). But nxc goes through SMB/NTLM: the DC then logs a 4776, \"the computer attempted to validate the credentials of an account\", with error code 0xc000006a (bad password). Practical lesson: always check in the SIEM which event the attack actually produces, not the one you imagine.",
      },
      {
        q: "How do you tell spraying apart from a distracted user?",
        a: "By correlation. One failure on one account is noise. My rule 100200 only fires if several DIFFERENT accounts fail within a short window. Technically, it builds on the native failure rule (if_matched_sid 60104), filters the 4776 event, and uses a different field (different_field on the targeted account name) with a frequency of 3 accounts in 120 seconds. That is exactly the spraying signature: one password, many accounts.",
      },
      {
        q: "What makes alice.martin vulnerable?",
        a: "A weak, guessable password: \"Hiver2026!\" meets the complexity policy (uppercase, digit, special character) but follows the ultra-common season+year pattern. The other two user accounts, with truly random passwords, hold. That is the whole point of spraying: it does not crack a password, it finds the weak link.",
      },
      {
        q: "And in production, how do you defend against it?",
        a: "MFA (the password alone no longer suffices), a password policy banning common patterns, smart lockout, and watching the \"one source → N accounts\" pattern — exactly what this rule does. For the Blue Team it is a high-value signal: it often precedes a successful compromise.",
      },
    ],
    mitre: [
      { id: "T1110.003", name: "Brute Force: Password Spraying", note: "One plausible password tried across many domain accounts; detected by correlation (custom rule 100200, level 10) on 4776 events" },
    ],
    actions: [
      "Done: spraying replayed from Kali (nxc/SMB) against the corp.lab DC; alice.martin (weak password) compromised, strong-password accounts hold",
      "Detection: custom rule 100200 (level 10, T1110.003) — correlates 3 different accounts failing (4776) within 120 s from a single source",
      "Field lesson: the attack produces 4776 (NTLM), not 4625/4771 — always check the real event in the SIEM",
      "Hardening (outside the exercise): MFA, ban season+year password patterns, lockout, monitor the 1→N pattern",
    ],
    lesson:
      "The strength of a detection is not in the single event but in the correlation: one failure is noise, ten accounts failing together from one source are an attack. And before writing a rule, you check which event the attack truly produces — here 4776, not the one expected.",
  },
  "ir-015-kerberoasting-ad": {
    title: "Active Directory scenario: Kerberoasting (and the rule that refused to fire)",
    date: "24 December 2026",
    verdict: "Exercise: detected after investigation (rule 100210, level 12)",
    tags: ["Homelab", "Active Directory", "Kerberos", "Wazuh 100210", "4769", "RC4", "Kerberoasting", "T1558.003"],
    summary:
      "With a plain domain account, an attacker can request a Kerberos \"service ticket\" for any service account, then crack its password offline, at leisure. That is Kerberoasting. I replay it against svc-sql and recover its password (\"Password1\") in seconds. But the most instructive part was the detection: my rule was correct and would not fire. The investigation revealed a native Wazuh rule \"stealing\" the event — a real detection-engineering problem, solved then validated (level 12).",
    context:
      "Kerberoasting (MITRE T1558.003) abuses a normal Kerberos mechanism: any authenticated user can request a service ticket (TGS) for an account that carries an SPN (Service Principal Name). That ticket is encrypted with the hash of the service account's password. If the attacker forces the server to hand it over in RC4 (encryption type 0x17, weaker than AES), they can test millions of passwords offline until they recover the account's one. No \"failure\" alert fires: the ticket request itself is perfectly legitimate.",
    timeline: [
      { t: "T0", e: "From Kali: impacket-GetUserSPNs -dc-ip 10.20.0.20 corp.lab/alice.martin:'…' -request" },
      { t: "T0", e: "The DC returns a service ticket for svc-sql, in $krb5tgs$23$ format (23 = RC4)" },
      { t: "T0 + s", e: "Offline cracking: john --format=krb5tgs with rockyou → password recovered: \"Password1\" (hashcat refused, not enough GPU memory on the lab's Kali — john does the job on CPU)" },
      { t: "Detection", e: "On the DC: event 4769 (service ticket requested) with ticketEncryptionType 0x17 and serviceName svc-sql — but NO Wazuh alert despite a rule in place" },
      { t: "After fix", e: "Attack replayed: rule 100210 \"probable Kerberoasting\" level 12 fired" },
    ],
    investigation: [
      {
        q: "How do you detect a request that is… normal?",
        a: "You don't detect the request, you detect the anomaly in it. The Kerberoasting red flag is a service ticket requested in RC4 (ticketEncryptionType = 0x17) when the domain can do AES (0x12). So my rule 100210 targets: event 4769 + encryption 0x17 + a service name that is not krbtgt. Precise and low-noise.",
      },
      {
        q: "The rule was correct… yet nothing came out. Why?",
        a: "The heart of the investigation. First, I proved the event did arrive: by enabling archiving of every event received by the manager (logall_json), I found my svc-sql 4769, correctly decoded. So neither the agent nor ingestion was at fault. The problem was in the rule engine: a native rule, 92651 (\"Successful Remote Logon\", level 0), catches ANY successful logon event coming from a remote IP — so my 4769 coming from Kali. Since Wazuh descends into the first matching child, 92651 \"took\" the event and downgraded it to level 0, before my rule was even evaluated.",
      },
      {
        q: "How did you confirm it, and fix it?",
        a: "Confirmed by comparison: the machine-account 4769s (from the local address ::1) showed up, but not those from Kali (a remote IP) — exactly 92651's criterion. Fixed by \"attaching\" my rule 100210 to 92651 (if_sid 92651) instead of the generic rule 60106: now, when 92651 recognises the remote logon, Wazuh evaluates my rule right after, which requalifies the event as Kerberoasting at level 12. Attack replayed: alert present.",
      },
      {
        q: "What does this teach about the detection engineer's job?",
        a: "That a rule that is \"right\" on paper can stay silent because of rule evaluation order. The right reflex is not random tinkering: you isolate the fault step by step (is the event generated? received? decoded? which rule catches it?), with the right tools (logall_json, inspecting the native ruleset). It is investigation, just like on a real incident.",
      },
    ],
    mitre: [
      { id: "T1558.003", name: "Steal or Forge Kerberos Tickets: Kerberoasting", note: "Service ticket (4769) requested in RC4 (0x17) for svc-sql, cracked offline (john); detected by custom rule 100210 (level 12) after fixing the anchor" },
    ],
    actions: [
      "Done: Kerberoasting replayed (impacket-GetUserSPNs) against svc-sql; RC4 ticket extracted and password \"Password1\" cracked offline with john",
      "Detection: custom rule 100210 (level 12, T1558.003) — 4769 + RC4 encryption (0x17) + service ≠ krbtgt",
      "Investigation: silent rule diagnosed (logall_json + ruleset inspection) → cause = native rule 92651 caught the event before mine; fixed by re-anchoring (if_sid 92651)",
      "Hardening (outside the exercise): service accounts as gMSA (long, rotating passwords), disable RC4 in favour of AES, monitor RC4 TGS requests",
    ],
    lesson:
      "Two lessons in one. On attack: a service account with a weak password endangers the whole domain, silently. On defence: a correct rule can stay mute because of rule order — knowing how to isolate the fault (event generated, received, decoded, caught by which rule) is a detection-engineering skill in its own right.",
  },
  "ir-016-dcsync-ad": {
    title: "Active Directory scenario: DCSync, stealing the domain's secrets",
    date: "24 December 2026",
    verdict: "Exercise: detected (custom rule 100220, level 12)",
    tags: ["Homelab", "Active Directory", "DCSync", "Wazuh 100220", "4662", "Replication", "T1003.006"],
    summary:
      "The most serious scenario: DCSync. By impersonating a domain controller, an attacker with enough rights asks the real DC to \"replicate\" the directory's secrets — that is, every password hash, including that of the krbtgt account, the master key used to forge Golden Tickets. I replay it with secretsdump: every hash in the domain falls, krbtgt included. Since replication is a normal mechanism between DCs, detecting it takes a fine-grained rule on event 4662 — validated here at level 12.",
    context:
      "DCSync (MITRE T1003.006) abuses Active Directory's replication protocol (DRSUAPI). Normally domain controllers sync with each other by replicating directory data. An account holding the \"DS-Replication-Get-Changes\" rights (by default: domain admins) can trigger that replication from any machine. The result: you get every account's hash without ever touching the DC as such, or dropping a tool on it. Getting the krbtgt hash is getting the keys to the kingdom: it lets you forge valid Kerberos tickets for anyone, indefinitely.",
    timeline: [
      { t: "T0", e: "From Kali: impacket-secretsdump -just-dc-ntlm 'corp.lab/administrateur@10.20.0.20'" },
      { t: "T0", e: "The DC accepts the replication and returns every NTLM hash: administrator (500), krbtgt (502), alice.martin, bob.durand, svc-sql…" },
      { t: "T0", e: "On the DC: 4662 events (\"operation on an object\") with the replication GUIDs 1131f6aa (Get-Changes) and 1131f6ad (Get-Changes-All), requested by the Administrator account" },
      { t: "Detection", e: "Wazuh: custom rule 100220 \"possible DCSync (replication of AD secrets)\" level 12, T1003.006" },
    ],
    investigation: [
      {
        q: "How do you spot a replication, since it is a legitimate mechanism?",
        a: "Through two combined clues. First, the 4662 event must carry the GUIDs of the sensitive replication rights: 1131f6aa-… (DS-Replication-Get-Changes) and 1131f6ad-… (…-All). Then — and this makes the difference — that right must be exercised by an account that is NOT a domain controller. A real replication is performed by a DC (machine account ending in $). Here it is the \"Administrator\" account (a user): the anomaly is obvious.",
      },
      {
        q: "How is that logic translated into the rule?",
        a: "Rule 100220 targets: event 4662 + the properties field containing one of the two replication GUIDs + an account name that does not end in \"$\" (so not a DC). These three conditions together are very specific to DCSync — on a single-DC setup like this one there is no legitimate replication, so zero false positives expected.",
      },
      {
        q: "Did this rule need a technical tweak?",
        a: "Yes, instructive. No native rule handles 4662: I first tried attaching my rule directly to the Windows event decoder, but it stayed mute — the event was \"consumed\" by the base rule. Inspecting the rule chain, I saw my 4662 (an audit success) matches native rule 60103 (\"Windows audit success event\"), which has no child for 4662. By attaching my rule to 60103, it becomes the only match: the alert fires at level 12. Same method as for Kerberoasting: find the right parent rule.",
      },
      {
        q: "Why is it the most critical attack of the lab?",
        a: "Because it hands over everything. With the krbtgt hash, an attacker forges a Golden Ticket: a Kerberos ticket valid for any account, admin included, that survives even a user password change. The only real remediation after a confirmed DCSync is to reset krbtgt twice. Hence the importance of detecting abnormal replication as it happens.",
      },
    ],
    mitre: [
      { id: "T1003.006", name: "OS Credential Dumping: DCSync", note: "DRSUAPI replication triggered by a non-DC account; 4662 events carrying GUIDs 1131f6aa / 1131f6ad; detected by custom rule 100220 (level 12)" },
    ],
    actions: [
      "Done: DCSync replayed (impacket-secretsdump) from Kali; every domain hash extracted, krbtgt (502) included",
      "Detection: custom rule 100220 (level 12, T1003.006) — 4662 + replication GUID (1131f6aa/1131f6ad) + an account that is not a DC",
      "Prerequisites in place: directory service access auditing (4662) enabled by GPO, and a replication SACL on the domain root",
      "Hardening (outside the exercise): strictly limit replication rights, monitor any non-DC replication 4662, and after a confirmed DCSync, reset krbtgt twice",
    ],
    lesson:
      "DCSync shows why \"domain admin\" is a power to guard like treasure: that single right is enough to siphon every secret, krbtgt included, without setting foot on the DC. For detection, the key is to tell legitimate replication (between DCs) from abusive replication (by a user account) — a rule of three well-chosen conditions.",
  },
};

export const reports: Report[] = fr.map((r) => ({ ...r, ...(en[r.slug] ?? {}) }));

export const severityLabel: Record<Report["severity"], string> = { info: "info", faible: "low", moyenne: "medium", "élevée": "high" };
