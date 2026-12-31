import type { ComponentType } from "react";

type ExamplesFile = Record<string, string | ComponentType>;

const files = import.meta.glob<string>("/src/components/ui/*.tsx", {
  eager: true,
  query: "?raw",
  import: "default",
});
const examples = import.meta.glob<ExamplesFile>("/src/gallery/examples/*.tsx", { eager: true });
const sources = import.meta.glob<string>("/src/gallery/examples/*.tsx", {
  eager: true,
  query: "?raw",
  import: "default",
});

export type Example = { title: string; note?: string; code: string; Preview: ComponentType };
export type Installed = {
  name: string;
  title: string;
  about?: string;
  parts: string[];
  source: string;
  examples: Example[];
};

const sentence = (words: string): string =>
  words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();

const EXAMPLE = /(?:^\/\*\* ((?:(?!\*\/)[^])*?) \*\/\n)?^(export function (\w+)\([^]*?^\})$/gm;

const examplesOf = (module: ExamplesFile, source: string): Example[] =>
  [...source.matchAll(EXAMPLE)].flatMap(([, note, code = "", name = ""]) => {
    const Preview = module[name];
    if (Preview === undefined || typeof Preview === "string") return [];
    const title = sentence(name.replace(/(?<=[a-z])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/g, " "));
    return [
      {
        title,
        code: code.replace(/^export /, ""),
        Preview,
        ...(note === undefined ? {} : { note }),
      },
    ];
  });

function isComponentFile(path: string): boolean {
  return (
    path.endsWith(".tsx") && !path.endsWith(".test.tsx") && !path.endsWith(".browser.test.tsx")
  );
}

export const installed: Installed[] = Object.entries(files)
  .filter(([path]) => isComponentFile(path))
  .map(([path, source]) => {
    const file = path.slice(path.lastIndexOf("/") + 1);
    const name = file.replace(".tsx", "");
    const examplesPath = `/src/gallery/examples/${file}`;
    const module = examples[examplesPath] ?? {};
    const list = /^export \{([^}]*)\}/m.exec(source)?.[1] ?? "";
    const named = [...source.matchAll(/^export (?:function|const) (\w+)/gm)].map(
      (match) => match[1]!,
    );
    return {
      name,
      title: sentence(name.replaceAll("-", " ")),
      ...(typeof module.about === "string" ? { about: module.about } : {}),
      parts: [
        ...list.split(",").flatMap((part) => part.trim().replace(/^type /, "") || []),
        ...named,
      ].filter((part, index, all) => part.length > 0 && all.indexOf(part) === index),
      source,
      examples: examplesOf(module, sources[examplesPath] ?? ""),
    };
  })
  .toSorted((a, b) => a.name.localeCompare(b.name));
