// Language-neutral data: links, repos, tech names. Anything a visitor reads as prose lives in
// src/content/dictionaries/<locale>.ts (#90). Components only read from these two places (#74).

export const siteUrl = "https://josuedev.dpdns.org";

export type Photo = { src: string; file: string; width: number; height: number };

export const profile: { name: string; photo: Photo | null } = {
  name: "Josue Lopez",
  // GitHub avatar, downloaded at build time by scripts/fetch-avatar.mjs (#88). If the file isn't
  // there (fetch failed) or photo is null, initials are shown. Alt text: dictionaries (photoAlt).
  photo: { src: "/profile.webp", file: "public/profile.webp", width: 400, height: 400 },
};

export type Social = { label: string; href: string; icon: "forgejo" | "github" | "linkedin" | "steam" | "email" };

// Shown in the contact section. Brand names, so not translated. Forgejo is the source of truth
// (#120); GitHub is a read-only push mirror, so it comes second (#147).
export const socials: Social[] = [
  { label: "Forgejo", href: "https://git.josuedev.dpdns.org/josue", icon: "forgejo" },
  { label: "GitHub", href: "https://github.com/josue270193", icon: "github" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/josue-david/", icon: "linkedin" },
  { label: "Steam", href: "https://steamcommunity.com/profiles/76561197989703136/", icon: "steam" },
  // { label: "Email", href: "mailto:<you>@<domain>", icon: "email" },
];

// `id` keys the project's texts in the dictionaries (projects.<id>).
export type Project = {
  id: "homelab" | "igdm";
  name: string;
  tech: string[];
  repo: string; // main source (Forgejo)
  mirror?: string; // read-only GitHub mirror, shown as a secondary link
  demos?: { id: DemoId; href: string }[];
};

export type DemoId = "whoami" | "api";

export const projects: Project[] = [
  {
    id: "homelab",
    name: "Homelab",
    tech: ["Docker Compose", "Traefik", "Cloudflare Tunnel", "Spring Boot", "Next.js", "GitHub Actions"],
    repo: "https://git.josuedev.dpdns.org/josue/homelab",
    mirror: "https://github.com/josue270193/homelab",
    demos: [
      { id: "whoami", href: "https://whoami.josuedev.dpdns.org" },
      { id: "api", href: "https://api.josuedev.dpdns.org/actuator/health" },
    ],
  },
  {
    // Local-only on purpose (no auth on its page), so no live demo (#165).
    id: "igdm",
    name: "IG DM tester",
    tech: ["Python", "FastAPI", "SQLite", "Ollama", "Docker", "Forgejo Actions"],
    repo: "https://git.josuedev.dpdns.org/josue/ig-dm-tester",
  },
];
