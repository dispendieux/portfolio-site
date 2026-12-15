// Récupéré au moment du build : l'état réel des pipelines des dépôts publics.
// Aucune donnée n'est chargée par le navigateur (zéro JavaScript côté client).
import { projects } from "./projects";

export type Posture = { name: string; ci: "vert" | "rouge" | "en cours" | "hors GitHub" | "indisponible"; updated: string };

const OWNER = "dispendieux";

async function getJson(url: string): Promise<any | null> {
  try {
    const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "portfolio-build" };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// Sans jeton, l'API GitHub limite à 60 requêtes par heure et par IP : sur les runners partagés,
// la limite est souvent déjà atteinte. La CI fournit donc son jeton éphémère (secret de build Docker).
export async function getPosture(): Promise<{ rows: Posture[]; at: string }> {
  const rows: Posture[] = [];
  for (const p of projects) {
    // Dernier run TERMINÉ : sinon ce dépôt se verrait toujours « en cours » pendant sa propre construction.
    // Projet sans code public (ex. vpn-lab) : on le dit, plutôt que d'afficher un faux état.
    if (!p.repo) {
      rows.push({ name: p.name, ci: "hors GitHub", updated: "—" });
      continue;
    }
    const repo = await getJson(`https://api.github.com/repos/${OWNER}/${p.slug}`);
    if (!repo || repo.private) {
      rows.push({ name: p.name, ci: "indisponible", updated: "—" });
      continue;
    }
    const runs = await getJson(
      `https://api.github.com/repos/${OWNER}/${p.slug}/actions/runs?branch=${repo.default_branch}&status=completed&per_page=1`,
    );
    const run = runs?.workflow_runs?.[0];
    const ci = !run ? "indisponible" : run.status !== "completed" ? "en cours" : run.conclusion === "success" ? "vert" : "rouge";
    rows.push({ name: p.name, ci, updated: (repo.pushed_at || "").slice(0, 10) || "—" });
  }
  return { rows, at: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC" };
}
