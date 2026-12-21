type HelpLink = { label: string; href: string; detail?: string };
export type HelpReply = { text: string; links?: HelpLink[] };
type ProcessRecord = {
  slug: string; name: string; family: string; group: string;
  summary: string; materials: string[]; features: string[];
};
type Catalog = { processes: readonly ProcessRecord[] };

export const helpPrompts = ["Find Arbor Milling", "Browse machines", "How can I contribute?"];
export const helpWelcome: HelpReply = {
  text: "I can help you find manufacturing processes, machines, and ways to contribute. What are you looking for?",
};

const stopWords = new Set("a about an and are at be browse can could do does explain find for give how i in is it list look me my of on or please process processes search show tell the to up use used want what when where which with would you".split(" "));
const words = (value: string) => value.normalize("NFKD").toLowerCase().match(/[a-z0-9]+/g) ?? [];
const terms = (value: string) => [...new Set(words(value).filter((word) => word.length > 1 && !stopWords.has(word)))];
const asSet = (value: string) => new Set(words(value));
const listText = (value: unknown) => Array.isArray(value) ? value.filter((item) => typeof item === "string").join(" ") : "";

function boundedDetail(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized.length > 210 ? normalized.slice(0, 209).trimEnd() + "…" : normalized || undefined;
}

export function catalogHelp(query: string, catalog: Catalog): HelpReply {
  const cleaned = query.trim().slice(0, 240);
  const normalized = words(cleaned).join(" ");
  const searchTerms = terms(cleaned);

  if (!normalized || /^(hi|hello|hey|help|what can you do|what do you do)$/.test(normalized)) return helpWelcome;
  if (/\b(contribut\w*|submit|report|suggest)\b|\badd (a |new )?(process|entry)\b/.test(normalized)) {
    return { text: "The Contribute page explains what to include in a new entry or correction, such as sources that support the change. Suggestions go through review before publishing.", links: [{ label: "Contribute to OMKAR", href: "/contribute" }] };
  }
  if (/^(browse |find |show me |view |open |where (are|is) (the )?)?machines?( library)?$/.test(normalized) || /\b(machine library|machine models?)\b/.test(normalized)) {
    return { text: "The Machine Library separates equipment types from specific manufacturer models and their documented specifications.", links: [{ label: "Open the Machine Library", href: "/machines" }] };
  }
  if (/^(browse |find |show me |view |open )?capabilities$|\bcapability library\b/.test(normalized)) {
    return { text: "The Capabilities page is a good starting point for finding what a process or machine can do.", links: [{ label: "Browse capabilities", href: "/capabilities" }, { label: "Browse requirements and outcomes", href: "/requirements" }] };
  }
  if (/^(browse |view |open |show me )?(the )?process(es)?( library)?$/.test(normalized)) {
    return { text: "The Process Library lets you search by process name and filter by manufacturing family.", links: [{ label: "Open the Process Library", href: "/processes" }] };
  }

  const matches = catalog.processes.flatMap((process) => {
    if (!searchTerms.length || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(process.slug) || typeof process.name !== "string") return [];
    const nameWords = asSet(process.name);
    const descriptionWords = asSet([process.family, process.group, process.summary, listText(process.materials), listText(process.features)].join(" "));
    let score = 0;
    for (const term of searchTerms) {
      if (nameWords.has(term)) score += 8;
      else if (descriptionWords.has(term)) score += 2;
      else if (term.endsWith("s") && nameWords.has(term.slice(0, -1))) score += 5;
      else if (term.endsWith("s") && descriptionWords.has(term.slice(0, -1))) score += 1;
    }
    return score ? [{ process, score, exact: terms(process.name).join(" ") === searchTerms.join(" ") }] : [];
  }).sort((a, b) => Number(b.exact) - Number(a.exact) || b.score - a.score || a.process.name.localeCompare(b.process.name));

  if (!matches.length) return {
    text: "I didn’t find a matching process in OMKAR. Try a shorter process name or search the Knowledge Explorer. A missing entry doesn’t mean the process doesn’t exist.",
    links: [{ label: "Open the Knowledge Explorer", href: "/search" }],
  };
  return {
    text: matches[0].exact ? "Here’s the matching OMKAR profile." : "These OMKAR entries match parts of your question. Open a profile for the full context and sources.",
    links: (matches[0].exact ? matches.slice(0, 1) : matches.slice(0, 3)).map(({ process }) => ({
      label: process.name, href: "/processes/" + process.slug, detail: boundedDetail(process.summary),
    })),
  };
}
