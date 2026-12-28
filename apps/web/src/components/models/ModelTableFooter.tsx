import { T, useGT } from "gt-react";

import { Button } from "../ui/button";
import type { GroupedModelSearch } from "./useModelSearch";

export function ModelTableFooter({ search }: { readonly search: GroupedModelSearch }) {
  const gt = useGT();
  const { rows, isSearching, showAll, unratedCount } = search;
  return (
    <>
      {rows.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          {isSearching
            ? gt`No models match your search.`
            : gt`None of your models have benchmarks yet.`}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {search.showMore ? (
          <Button size="xs" variant="outline" onClick={search.showMore}>
            <T>Show more</T>
          </Button>
        ) : null}
        {!isSearching && search.hasMoreModels ? (
          <Button size="xs" variant="ghost" onClick={search.toggleShowAll}>
            {showAll ? gt`Show less` : gt`Show all, including older versions`}
          </Button>
        ) : null}
        {!isSearching && unratedCount > 0 ? (
          <span className="text-xs text-muted-foreground">
            {gt`Search to find models without benchmarks (${{ count: unratedCount }}).`}
          </span>
        ) : null}
      </div>
    </>
  );
}
