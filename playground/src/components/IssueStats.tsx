import { useEffect, useState } from "react";
import { getIssueCounts, REPO_URL, type IssueCounts } from "../data/liveStats";
import StatsPanel from "./StatsPanel";
import "./IssueStats.css";

const ISSUES_URL = `${REPO_URL}/issues`;

const TILES: { key: keyof IssueCounts; label: string; query: string }[] = [
  { key: "total", label: "Total issues", query: "is:issue" },
  { key: "open", label: "Open defects", query: "is:issue is:open" },
  { key: "closed", label: "Closed defects", query: "is:issue is:closed" },
];

export default function IssueStats() {
  const [counts, setCounts] = useState<IssueCounts | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getIssueCounts().then(
      (result) => active && setCounts(result),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, []);

  return (
    <StatsPanel
      title="Issues"
      subtitle="Reported on GitHub, all packages"
      href={ISSUES_URL}
    >
      <div className="issue-stats-tiles">
        {TILES.map(({ key, label, query }) => (
          <a
            key={key}
            className={`issue-stat issue-stat--${key}`}
            href={`${ISSUES_URL}?q=${encodeURIComponent(query)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="issue-stat-value">
              {counts ? counts[key].toLocaleString("en-US") : failed ? "–" : "…"}
            </span>
            <span className="issue-stat-label">{label}</span>
          </a>
        ))}
      </div>
      {failed && (
        <p role="status">
          Couldn't load the counts from GitHub.
        </p>
      )}
    </StatsPanel>
  );
}
