import { useId, type ReactNode } from "react";
import "./StatsPanel.css";

interface StatsPanelProps {
  title: string;
  subtitle: string;
  href: string;
  children: ReactNode;
}

/** Bordered landing page panel with a title and a link to GitHub. */
export default function StatsPanel({
  title,
  subtitle,
  href,
  children,
}: StatsPanelProps) {
  const titleId = useId();
  return (
    <section className="stats-panel" aria-labelledby={titleId}>
      <div className="stats-panel-header">
        <div>
          <h2 id={titleId}>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <a href={href} target="_blank" rel="noopener noreferrer">
          View on GitHub
        </a>
      </div>
      {children}
    </section>
  );
}
