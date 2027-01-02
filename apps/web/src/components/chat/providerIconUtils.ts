import type { ProviderDriverKind } from "@t3tools/contracts/providerInstance";
import { resolveModelShortName } from "@t3tools/client-runtime/provider-clients";

export type ModelEsque = {
  slug: string;
  name: string;
  shortName?: string | undefined;
  subProvider?: string | undefined;
  aliases?: ReadonlyArray<string> | undefined;
  isDefault?: boolean | undefined;
  badge?: "new" | undefined;
  isLegacy?: boolean | undefined;
  notice?: string | undefined;
  isUnavailable?: boolean | undefined;
  isHidden?: boolean | undefined;
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripLeadingQualifier(value: string, qualifier: string | null | undefined): string {
  const trimmedQualifier = qualifier?.trim();
  if (!trimmedQualifier) {
    return value;
  }

  const pattern = new RegExp(`^${escapeRegExp(trimmedQualifier)}(?:\\s*[.:/-]\\s*|\\s+)`, "iu");
  return value.replace(pattern, "").trim() || value;
}

type ModelCatalog = ReadonlyArray<{ readonly name: string }>;

/**
 * Finds the one version in a name such as "Claude Opus 5.6". Names with none, or with a second
 * number that could be a date or build, are left alone. So is text in parentheses:
 * "Fusion (Claude Opus 5.5 Medium + SWE-2 High)" has no version of its own.
 */
function findModelVersion(name: string) {
  const [head = ""] = name.split("(", 1);
  const [match, another] = head.matchAll(/(^|[\s-])v?(\d+(?:\.\d+)*)(?=$|[\s-])/giu);
  if (!match || another) return null;
  const rest = (name.slice(0, match.index) + name.slice(match.index + match[0].length)).trim();
  if (!rest) return null;
  return {
    family: rest.toLowerCase().replaceAll(/[\s-]+/gu, " "),
    version: match[2]!.split(".").map(Number),
    // "GPT-5.5" without its number would name the vendor, not a model.
    nameWithoutVersion: match[1] === "-" && !/\s/u.test(rest) ? name : rest,
  };
}

function compareVersions(left: ReadonlyArray<number>, right: ReadonlyArray<number>): number {
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

// Sidebar rows each label a model, and some catalogs hold hundreds, so each is scanned once.
const newestVersionsByCatalog = new WeakMap<
  ModelCatalog,
  ReadonlyMap<string, ReadonlyArray<number>>
>();

function newestVersions(catalog: ModelCatalog): ReadonlyMap<string, ReadonlyArray<number>> {
  const cached = newestVersionsByCatalog.get(catalog);
  if (cached) return cached;
  const newest = new Map<string, ReadonlyArray<number>>();
  for (const { name } of catalog) {
    const found = findModelVersion(name);
    if (!found) continue;
    const previous = newest.get(found.family);
    if (!previous || compareVersions(found.version, previous) > 0) {
      newest.set(found.family, found.version);
    }
  }
  newestVersionsByCatalog.set(catalog, newest);
  return newest;
}

/** Whether the catalog has a newer version of the same model, as Opus 5.6 is to Opus 5.5. */
export function isSupersededModel(model: { readonly name: string }, catalog: ModelCatalog) {
  const found = findModelVersion(model.name);
  const newest = found && newestVersions(catalog).get(found.family);
  return newest ? compareVersions(newest, found.version) > 0 : false;
}

function isLatestModel(model: { readonly name: string }, catalog: ModelCatalog): boolean {
  const found = findModelVersion(model.name);
  const newest = found && newestVersions(catalog).get(found.family);
  return newest ? compareVersions(newest, found.version) <= 0 : false;
}

/**
 * With a `catalog`, the newest version of a model goes without its number: "Claude Opus", but
 * "Claude Opus 5.5". Pass the provider's whole catalog, including models the user hid, or an
 * older one passes for the newest.
 */
export function getDisplayModelName(
  model: ModelEsque,
  options?: { preferShortName?: boolean; catalog?: ModelCatalog | undefined },
): string {
  const name = options?.preferShortName && model.shortName ? model.shortName : model.name;
  const label =
    options?.catalog && isLatestModel(model, options.catalog)
      ? (findModelVersion(name)?.nameWithoutVersion ?? name)
      : name;
  return stripLeadingQualifier(label, model.subProvider);
}

export function getTriggerDisplayModelName(
  model: ModelEsque,
  driverKind: ProviderDriverKind | null | undefined,
  catalog?: ModelCatalog,
): string {
  const shortName = resolveModelShortName(model, driverKind);
  return getDisplayModelName({ ...model, shortName }, { preferShortName: true, catalog });
}
