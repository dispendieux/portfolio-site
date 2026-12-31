// Textes de l'interface en français et en anglais, et correspondance des adresses.
export type Lang = "fr" | "en";

export const ui = {
  fr: {
    nav: { projects: "projets", reports: "rapports", attack: "att&ck", attacked: "sous attaque", posture: "posture", whoami: "whoami" },
    switchLabel: "EN",
    switchTitle: "Read in English",
    status: { live: "en ligne", wip: "en cours" },
    title: "Yusei — Analyste SOC · Blue Team · DevSecOps",
    description: "Portfolio de Yusei : SOC, Blue Team et DevSecOps. Du commit au SOC.",
    skip: "Aller au contenu",
    footer1: "Ce site n'exécute aucun JavaScript : sa politique de sécurité (CSP) interdit tout script. Il n'est déployé que si tous les contrôles de",
    footer2: "passent.",
    source: "code source",
    // Projet
    context: "Contexte",
    built: "Ce que j'ai construit",
    decisions: "Décisions",
    proof: "Preuves",
    code: "voir le code ↗",
    allProjects: "← tous les projets",
    // Rapports
    summary: "Résumé",
    timeline: "Chronologie",
    time: "Heure (Paris)",
    event: "Événement",
    analysis: "Analyse",
    actions: "Actions",
    lesson: "Leçon",
    date: "date",
    severity: "sévérité",
    source2: "source",
    allReports: "← tous les rapports",
    homelab: "le homelab SOC",
  },
  en: {
    nav: { projects: "projects", reports: "reports", attack: "att&ck", attacked: "under attack", posture: "posture", whoami: "whoami" },
    switchLabel: "FR",
    switchTitle: "Lire en français",
    status: { live: "live", wip: "in progress" },
    title: "Yusei — SOC Analyst · Blue Team · DevSecOps",
    description: "Yusei's portfolio: SOC, Blue Team and DevSecOps. From commit to SOC.",
    skip: "Skip to content",
    footer1: "This site runs no JavaScript: its security policy (CSP) forbids any script. It is only deployed if every check of",
    footer2: "passes.",
    source: "source code",
    context: "Context",
    built: "What I built",
    decisions: "Decisions",
    proof: "Proof",
    code: "view the code ↗",
    allProjects: "← all projects",
    summary: "Summary",
    timeline: "Timeline",
    time: "Time (Paris)",
    event: "Event",
    analysis: "Analysis",
    actions: "Actions",
    lesson: "Lesson",
    date: "date",
    severity: "severity",
    source2: "source",
    allReports: "← all reports",
    homelab: "the SOC homelab",
  },
} as const;

// Une même page dans les deux langues : /projets/x/ <-> /en/projects/x/
const segs: [string, string][] = [["/projets/", "/projects/"], ["/rapports/", "/reports/"], ["/couverture/", "/coverage/"], ["/sous-attaque/", "/under-attack/"]];

export function toLang(path: string, lang: Lang): string {
  let p = path.replace(/^\/en(?=\/|$)/, "") || "/";
  if (lang === "en") {
    for (const [fr, en] of segs) if (p.startsWith(fr)) p = en + p.slice(fr.length);
    return "/en" + (p === "/" ? "/" : p);
  }
  for (const [fr, en] of segs) if (p.startsWith(en)) p = fr + p.slice(en.length);
  return p;
}

export const href = (lang: Lang, frPath: string) => (lang === "en" ? toLang(frPath, "en") : frPath);
