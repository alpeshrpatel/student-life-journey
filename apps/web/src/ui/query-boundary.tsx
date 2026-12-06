import type { JSX, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useOnline } from "../lib/offline/use-online.js";
import { StateBlock } from "./state-block.js";

export interface QueryLike<T> {
  data: T | undefined;
  isPending: boolean;
  isError: boolean;
  isFetching?: boolean;
  refetch: () => unknown;
}

/** Renders the right state for a TanStack Query result; children get the data. */
export function QueryBoundary<T>(props: {
  query: QueryLike<T>;
  skeleton: ReactNode;
  errorTitle: string;
  errorMessage?: string;
  /** Screen-specific loading announcement; defaults to "Loading…". */
  loadingLabel?: string;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}): JSX.Element {
  const { t } = useTranslation();
  const online = useOnline();
  const { query } = props;
  // Stale data beats an error screen: data wins over a failed background refetch.
  if (query.data !== undefined) {
    if (props.isEmpty?.(query.data) === true) return <>{props.empty}</>;
    return <>{props.children(query.data)}</>;
  }
  // Never loaded and no connection: say so, instead of a skeleton that will not finish (S-R2-005).
  if (!online && !query.isError) {
    return (
      <StateBlock
        kind="offline"
        title={t("offline.blockedTitle")}
        message={t("offline.blockedMessage")}
      />
    );
  }
  if (query.isError) {
    return (
      <StateBlock
        kind="error"
        title={props.errorTitle}
        {...(props.errorMessage === undefined ? {} : { message: props.errorMessage })}
        actionLabel={t("state.retry")}
        busy={query.isFetching === true}
        onAction={() => void query.refetch()}
      />
    );
  }
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        {props.loadingLabel ?? t("state.loading")}
      </span>
      {props.skeleton}
    </div>
  );
}
