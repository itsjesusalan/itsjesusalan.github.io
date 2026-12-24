import { parse } from "yaml";
import raw from "../../portfolio.yaml?raw";

export const SHAPES = ["brain", "molecule", "prototypes", "organ", "documents"] as const;
export type Shape = (typeof SHAPES)[number];

export interface Project {
  title: string;
  shape: Shape;
  summary: string;
  tools: string[];
  url?: string;
}
export interface Publication {
  title: string;
  authors: string;
  venue: string;
  year: number;
  doi: string;
  type?: "article" | "inproceedings";
}
export interface Talk {
  title: string;
  venue: string;
  year: number;
}
export interface Job {
  place: string;
  role: string;
  where: string;
  supervisor?: string;
  url?: string;
  start: string;
  end: string;
  summary: string;
}
export interface Portfolio {
  name: string;
  headline: string;
  location: string;
  email: string;
  cv?: string;
  about: string[];
  languages: string[];
  interests: string[];
  links: { name: string; url: string }[];
  projects: Project[];
  publications: Publication[];
  experience: Job[];
  education: { degree: string; school: string; dates: string; note?: string }[];
  talks: Talk[];
  leadership?: string[];
  skills: Record<string, string[]>;
}

export const data = parse(raw) as Portfolio;

// The hosted preview cannot serve downloads, so it hides the CV.
if (import.meta.env.PUBLIC_PREVIEW) data.cv = undefined;

export const slug = (kind: string, title: string) =>
  `${kind}-${title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 48)
    .replace(/^-|-$/g, "")}`;

export const works = [
  ...data.projects.map((w) => ({ ...w, kind: "Project", id: slug("project", w.title) })),
  ...data.publications.map((w) => ({ ...w, kind: "Paper", id: slug("paper", w.title) })),
  ...data.talks.map((w) => ({ ...w, kind: "Talk", id: slug("talk", w.title) })),
];

for (const project of data.projects) {
  if (!SHAPES.includes(project.shape)) {
    throw new Error(
      `portfolio.yaml: "${project.title}" has shape "${project.shape}". Use one of: ${SHAPES.join(", ")}.`,
    );
  }
}

/** A BibTeX entry. "and others" stands for the authors not listed here. */
export function bibtex(p: Publication) {
  const names = p.authors.split(";").map((n) => n.trim());
  const plain = (t: string) => t.normalize("NFD").replace(/[^A-Za-z0-9 ]/g, "");
  const key = `${plain(names[0].split(",")[0]).replace(/ /g, "")}${p.year}${plain(p.title.split(" ").find((w) => w.length > 4) ?? "")}`;
  const type = p.type ?? "article";
  const [venue, volume] = p.venue.split(/, (?=\d)/);
  const issue = volume?.match(/\((\d+)\)/)?.[1];
  const fields: [string, string | number | undefined][] = [
    ["title", `{${p.title}}`],
    ["author", `${names.join(" and ")} and others`],
    [type === "article" ? "journal" : "booktitle", venue],
    ["volume", volume?.replace(/\(.*/, "")],
    ["number", issue],
    ["year", p.year],
    ["doi", p.doi],
  ];
  const lines = fields.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`);
  return `@${type}{${key.toLowerCase()},\n${lines.join(",\n")}\n}`;
}
