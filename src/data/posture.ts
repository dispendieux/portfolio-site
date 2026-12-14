// Récupéré au moment du build : l'état réel des pipelines des dépôts publics.
// Aucune donnée n'est chargée par le navigateur (zéro JavaScript côté client).
import { projects } from "./projects";

export type Posture = { name: string; ci: "vert" | "rouge" | "en cours" | "à venir"; updated: string };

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

export async function getPosture(): Promise<{ rows: Posture[]; at: string }> {
  const rows: Posture[] = [];
  for (const p of projects) {
    const repo = await getJson(`https://api.github.com/repos/${OWNER}/${p.slug}`);
    if (!repo || repo.private) {
      rows.push({ name: p.name, ci: "à venir", updated: "—" });
      continue;
    }
    const runs = await getJson(
      `https://api.github.com/repos/${OWNER}/${p.slug}/actions/runs?branch=${repo.default_branch}&per_page=1`,
    );
    const run = runs?.workflow_runs?.[0];
    const ci = !run ? "à venir" : run.status !== "completed" ? "en cours" : run.conclusion === "success" ? "vert" : "rouge";
    rows.push({ name: p.name, ci, updated: (repo.pushed_at || "").slice(0, 10) || "—" });
  }
  return { rows, at: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC" };
}
