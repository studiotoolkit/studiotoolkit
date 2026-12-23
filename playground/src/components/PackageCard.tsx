import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDownloads, REPO_URL } from "../data/liveStats";
import "./PackageCard.css";

export interface PackageInfo {
  name: string;
  directory: string;
  image: string;
  demo: string;
  description: string;
  keywords: string[];
}

export interface PackageStats {
  version: string;
  testsPassed: number;
  testsTotal: number;
}

interface PackageCardProps {
  info: PackageInfo;
  stats?: PackageStats;
}

export default function PackageCard({ info, stats }: PackageCardProps) {
  const [downloads, setDownloads] = useState<number | null>(null);
  const npmUrl = `https://www.npmjs.com/package/${info.name}`;

  useEffect(() => {
    let active = true;
    getDownloads(info.name).then(
      (total) => active && setDownloads(total),
      () => {}, // The badge is optional: leave it out if npm can't be reached.
    );
    return () => {
      active = false;
    };
  }, [info.name]);

  const allPassed = stats && stats.testsPassed === stats.testsTotal;

  return (
    <article className="package-card">
      <Link to={info.demo} className="package-card-image">
        <img src={info.image} alt={`${info.name} preview`} loading="lazy" />
      </Link>
      <div className="package-card-body">
        <h2>
          <a href={npmUrl} target="_blank" rel="noopener noreferrer">
            {info.name}
          </a>
        </h2>
        <div className="package-card-badges">
          {stats && (
            <>
              <span className="package-badge">v{stats.version}</span>
              <span
                className={`package-badge package-badge--${allPassed ? "pass" : "fail"}`}
              >
                {allPassed
                  ? `✓ ${stats.testsPassed} tests passed`
                  : `${stats.testsPassed} of ${stats.testsTotal} tests passed`}
              </span>
            </>
          )}
          {downloads !== null && (
            <span
              className="package-badge package-badge--downloads"
              title="Total npm downloads"
            >
              ↓ {downloads.toLocaleString("en-US")} downloads
            </span>
          )}
        </div>
        <p className="package-card-description">{info.description}</p>
        <ul className="package-card-keywords" aria-label="Keywords">
          {info.keywords.map((keyword) => (
            <li key={keyword}>{keyword}</li>
          ))}
        </ul>
        <div className="package-card-links">
          <Link to={info.demo}>Live demo</Link>
          <a href={npmUrl} target="_blank" rel="noopener noreferrer">
            npm
          </a>
          <a
            href={`${REPO_URL}/tree/HEAD/packages/${info.directory}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Source
          </a>
        </div>
      </div>
    </article>
  );
}
