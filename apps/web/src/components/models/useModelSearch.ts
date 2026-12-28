import type { ComparedModel } from "@t3tools/client-runtime/model-comparison/catalog";
import { useState } from "react";

/** Provider catalogs can hold hundreds of models. */
const PAGE_ROWS = 60;

const isRated = (model: ComparedModel) => model.creator !== null;

function searchPool(
  models: ReadonlyArray<ComparedModel>,
  standoutIds: ReadonlySet<string>,
  needle: string,
  showAll: boolean,
) {
  // A search covers everything: "no results" for a model the provider offers would be wrong.
  return needle
    ? models.filter(
        (model) =>
          model.label.toLowerCase().includes(needle) ||
          model.offers.some(({ slug }) => slug.toLowerCase().includes(needle)),
      )
    : models.filter((model) => (showAll ? isRated(model) : standoutIds.has(model.id)));
}

function useSearchState() {
  const [term, setTerm] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [rowLimit, setRowLimit] = useState(PAGE_ROWS);
  return {
    term,
    needle: term.trim().toLowerCase(),
    showAll,
    rowLimit,
    setTerm: (next: string) => {
      setTerm(next);
      setRowLimit(PAGE_ROWS);
    },
    toggleShowAll: () => setShowAll(!showAll),
    showMore: (total: number) =>
      total > rowLimit ? () => setRowLimit(rowLimit + PAGE_ROWS) : null,
  };
}

function searchMeta(models: ReadonlyArray<ComparedModel>, standoutIds: ReadonlySet<string>) {
  return {
    hasMoreModels: models.filter(isRated).length > standoutIds.size,
    unratedCount: models.filter((model) => !isRated(model)).length,
  };
}

/** The table rows for the current search, one per model, and what is still hidden. */
export function useGroupedModelSearch(
  models: ReadonlyArray<ComparedModel>,
  standoutIds: ReadonlySet<string>,
  compare: (left: ComparedModel, right: ComparedModel) => number,
) {
  const search = useSearchState();
  const rows = searchPool(models, standoutIds, search.needle, search.showAll).toSorted(compare);
  return {
    term: search.term,
    setTerm: search.setTerm,
    rows: rows.slice(0, search.rowLimit),
    isSearching: search.needle !== "",
    showAll: search.showAll,
    toggleShowAll: search.toggleShowAll,
    showMore: search.showMore(rows.length),
    ...searchMeta(models, standoutIds),
  };
}

export type GroupedModelSearch = ReturnType<typeof useGroupedModelSearch>;
