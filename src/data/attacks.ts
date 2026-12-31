// Attaques reçues par le serveur, agrégées par le minuteur « attack-stats » (infra-vps)
// et relues au build. Données DIFFÉRÉES et ANONYMISÉES : agrégats seulement,
// géolocalisation au pays, aucune IP, rien sur les détections en place.

export type AttackCountry = { cc: string; count: number };
export type AttackType = { key: string; count: number };
export type AttackDay = { date: string; count: number };

export type Attacks = {
  generated: string;      // quand le serveur a publié ces chiffres (UTC)
  delay_days: number;     // les données s'arrêtent il y a N jours (différé)
  window_days: number;    // elles couvrent les N jours précédents
  total: number;          // total d'événements bloqués sur la fenêtre
  countries: AttackCountry[];
  types: AttackType[];
  timeline: AttackDay[];
  demo?: boolean;         // true = données de démonstration (serveur injoignable au build)
};

// Démo clairement étiquetée : affichée seulement si le serveur est injoignable au build,
// exactement comme pour threats.json. Chiffres plausibles, pas des vrais relevés.
const DEMO: Attacks = {
  generated: "2026-12-24T00:00:00Z",
  delay_days: 7,
  window_days: 14,
  total: 48213,
  countries: [
    { cc: "CN", count: 11840 }, { cc: "RU", count: 7320 }, { cc: "US", count: 5110 },
    { cc: "IN", count: 4280 }, { cc: "BR", count: 3190 }, { cc: "VN", count: 2740 },
    { cc: "NL", count: 2210 }, { cc: "DE", count: 1980 }, { cc: "KR", count: 1660 },
    { cc: "FR", count: 1240 }, { cc: "SG", count: 980 }, { cc: "GB", count: 760 },
  ],
  types: [
    { key: "ssh_bruteforce", count: 29600 },
    { key: "web_probe", count: 9400 },
    { key: "scanner", count: 5100 },
    { key: "exploit_attempt", count: 2600 },
    { key: "auth_spray", count: 1100 },
    { key: "bot", count: 413 },
  ],
  timeline: [
    { date: "2026-12-11", count: 2980 }, { date: "2026-12-12", count: 3410 },
    { date: "2026-12-13", count: 3120 }, { date: "2026-12-14", count: 4650 },
    { date: "2026-12-15", count: 5210 }, { date: "2026-12-16", count: 3880 },
    { date: "2026-12-17", count: 3010 }, { date: "2026-12-18", count: 2760 },
    { date: "2026-12-19", count: 3300 }, { date: "2026-12-20", count: 3940 },
    { date: "2026-12-21", count: 4120 }, { date: "2026-12-22", count: 2890 },
    { date: "2026-12-23", count: 2543 }, { date: "2026-12-24", count: 2400 },
  ],
  demo: true,
};

export async function getAttacks(): Promise<Attacks> {
  try {
    const res = await fetch(process.env.ATTACKS_URL || "https://pf2xgzlj.com/attacks.json", {
      headers: { "User-Agent": "portfolio-build" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return DEMO;
    const d = await res.json();
    if (d && Array.isArray(d.countries) && Array.isArray(d.types) && Array.isArray(d.timeline)) {
      // Pendant la montée en charge (pas encore de jour assez ancien pour le différé),
      // le vrai fichier est vide : on montre la démo plutôt qu'une page à zéro.
      if (d.types.length === 0 && d.countries.length === 0) return DEMO;
      return { demo: false, ...d } as Attacks;
    }
    return DEMO;
  } catch {
    return DEMO;
  }
}

// Noms des pays (ISO 3166-1 alpha-2) pour l'affichage. Repli sur le code si absent.
export const countryName: Record<string, { fr: string; en: string }> = {
  CN: { fr: "Chine", en: "China" }, RU: { fr: "Russie", en: "Russia" },
  US: { fr: "États-Unis", en: "United States" }, IN: { fr: "Inde", en: "India" },
  BR: { fr: "Brésil", en: "Brazil" }, VN: { fr: "Viêt Nam", en: "Vietnam" },
  NL: { fr: "Pays-Bas", en: "Netherlands" }, DE: { fr: "Allemagne", en: "Germany" },
  KR: { fr: "Corée du Sud", en: "South Korea" }, FR: { fr: "France", en: "France" },
  SG: { fr: "Singapour", en: "Singapore" }, GB: { fr: "Royaume-Uni", en: "United Kingdom" },
  ID: { fr: "Indonésie", en: "Indonesia" }, UA: { fr: "Ukraine", en: "Ukraine" },
  IR: { fr: "Iran", en: "Iran" }, TR: { fr: "Turquie", en: "Turkey" },
  JP: { fr: "Japon", en: "Japan" }, CA: { fr: "Canada", en: "Canada" },
  PL: { fr: "Pologne", en: "Poland" }, RO: { fr: "Roumanie", en: "Romania" },
  HK: { fr: "Hong Kong", en: "Hong Kong" }, TW: { fr: "Taïwan", en: "Taiwan" },
};
