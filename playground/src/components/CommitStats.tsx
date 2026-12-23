import { useEffect, useState } from "react";
import {
  getMonthlyCommits,
  PROFILE_URL,
  type MonthCommits,
} from "../data/liveStats";
import StatsPanel from "./StatsPanel";
import "./CommitStats.css";

const formatMonth = (month: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", {
    ...options,
    timeZone: "UTC",
  });

/** GitHub's activity overview for one month. */
function monthUrl(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return `${PROFILE_URL}?tab=overview&from=${month}-01&to=${month}-${lastDay}`;
}

export default function CommitStats() {
  const [months, setMonths] = useState<MonthCommits[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getMonthlyCommits().then(
      (result) => active && setMonths(result),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, []);

  const total = months?.reduce((sum, { commits }) => sum + commits, 0);
  const max = Math.max(1, ...(months ?? []).map(({ commits }) => commits));

  return (
    <StatsPanel
      title="Code commits"
      subtitle={`${total === undefined ? "" : `${total.toLocaleString("en-US")} commits, `}last 12 months`}
      href={PROFILE_URL}
    >
      {failed ? (
        <p role="status">Couldn't load the commits from GitHub.</p>
      ) : (
        <ol className="commit-chart" aria-busy={!months}>
          {months?.map(({ month, commits }) => {
            const label = `${formatMonth(month, { month: "long", year: "numeric" })}: ${commits} ${commits === 1 ? "commit" : "commits"}`;
            return (
              <li key={month}>
                <a
                  href={monthUrl(month)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  data-tooltip={label}
                >
                  <span className="commit-plot">
                    {commits > 0 && (
                      <>
                        <span className="commit-value">{commits}</span>
                        <span
                          className="commit-bar"
                          style={{ height: `${(commits / max) * 80}%` }}
                        />
                      </>
                    )}
                  </span>
                  <span className="commit-month">
                    {formatMonth(month, { month: "short" })}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      )}
    </StatsPanel>
  );
}
