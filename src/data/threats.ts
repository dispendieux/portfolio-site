// Statistiques des menaces bloquées par le serveur, publiées par son minuteur threat-stats
// (infra-vps) et relues au moment du build. Uniquement des totaux : aucune adresse IP.

export type Threats = {
  generated: string;
  window_hours: number;
  ssh: { invalid_user: number; denied_user: number; scans: number; attempts: number; logins: number; unexpected_logins: number; top_usernames: string[] };
  fail2ban: { bans_24h: number; banned_now: number };
  web: { requests: number; probes: number };
};

export async function getThreats(): Promise<Threats | null> {
  try {
    const res = await fetch(process.env.THREATS_URL || "https://pf2xgzlj.com/threats.json", { headers: { "User-Agent": "portfolio-build" }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const d = await res.json();
    return d && d.ssh && d.fail2ban && d.web ? (d as Threats) : null;
  } catch {
    return null;
  }
}

// Audit CIS Debian 13 (module SCA de Wazuh) : avant et après le rôle « cis » d'infra-vps.
export const cis = {
  before: { date: "2026-12-15", pass: 100, fail: 99, na: 8 },
  after: { date: "2026-12-15", pass: 131, fail: 68, na: 8 } as null | { date: string; pass: number; fail: number; na: number },
};
export const cisScore = (r: { pass: number; fail: number }) => Math.floor((100 * r.pass) / (r.pass + r.fail)) // arrondi comme Wazuh;
