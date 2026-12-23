// Live numbers for the landing page, fetched by the browser from public,
// CORS-enabled APIs. Results are cached in localStorage to stay well within
// GitHub's limit for unauthenticated requests.

const REPO = "studiotoolkit/studiotoolkit";
const MINUTE = 60_000;
const FIRST_RELEASE_YEAR = 2026;

const COMMIT_REPOS = [REPO, "studiotoolkit/studiotoolkit.github.io"];
const PAGE_SIZE = 100;

export const PROFILE_URL = "https://github.com/studiotoolkit";
export const REPO_URL = `https://github.com/${REPO}`;

export interface IssueCounts {
  total: number;
  open: number;
  closed: number;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json() as Promise<T>;
}

/** Returns a fresh cached value, else loads one, else falls back to a stale one. */
async function cached<T>(
  key: string,
  maxAge: number,
  load: () => Promise<T>,
): Promise<T> {
  const storageKey = `studiotoolkit:${key}`;
  let entry: { value: T; savedAt: number } | null = null;
  try {
    entry = JSON.parse(localStorage.getItem(storageKey) ?? "null");
  } catch {
    // Storage is blocked or corrupt: carry on without a cache.
  }
  if (entry && Date.now() - entry.savedAt < maxAge) return entry.value;

  try {
    const value = await load();
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ value, savedAt: Date.now() }),
      );
    } catch {
      // Not being able to cache is fine.
    }
    return value;
  } catch (error) {
    if (entry) return entry.value;
    throw error;
  }
}

/** Issue counts for the repository. Pull requests are not included. */
export function getIssueCounts(): Promise<IssueCounts> {
  const count = async (state: "open" | "closed") => {
    const query = encodeURIComponent(`repo:${REPO} is:issue is:${state}`);
    const result = await fetchJson<{ total_count: number }>(
      `https://api.github.com/search/issues?q=${query}&per_page=1`,
    );
    return result.total_count;
  };
  return cached("issues", 10 * MINUTE, async () => {
    const [open, closed] = await Promise.all([count("open"), count("closed")]);
    return { total: open + closed, open, closed };
  });
}

/** All-time npm downloads. Queried per year, as npm caps the range of a request. */
export function getDownloads(packageName: string): Promise<number> {
  return cached(`downloads:${packageName}`, 6 * 60 * MINUTE, async () => {
    const today = new Date().toISOString().slice(0, 10);
    const years: number[] = [];
    for (let y = FIRST_RELEASE_YEAR; y <= Number(today.slice(0, 4)); y++) {
      years.push(y);
    }
    const totals = await Promise.all(
      years.map(async (year) => {
        const yearEnd = `${year}-12-31`;
        const end = yearEnd < today ? yearEnd : today;
        const result = await fetchJson<{ downloads: number }>(
          `https://api.npmjs.org/downloads/point/${year}-01-01:${end}/${packageName}`,
        );
        return result.downloads;
      }),
    );
    return totals.reduce((sum, n) => sum + n, 0);
  });
}

export interface MonthCommits {
  /** Calendar month in UTC, as YYYY-MM. */
  month: string;
  commits: number;
}

/** Commits per month across the public repositories, oldest month first. */
export function getMonthlyCommits(): Promise<MonthCommits[]> {
  return cached("commits", 60 * MINUTE, async () => {
    const now = new Date();
    const counts = new Map<string, number>();
    for (let ago = 11; ago >= 0; ago--) {
      const month = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - ago, 1),
      );
      counts.set(month.toISOString().slice(0, 7), 0);
    }
    const since = `${[...counts.keys()][0]}-01T00:00:00Z`;

    await Promise.all(
      COMMIT_REPOS.map(async (repo) => {
        for (let page = 1; ; page++) {
          const commits = await fetchJson<
            { commit: { committer: { date: string } } }[]
          >(
            `https://api.github.com/repos/${repo}/commits?since=${since}&per_page=${PAGE_SIZE}&page=${page}`,
          );
          for (const { commit } of commits) {
            const month = commit.committer.date.slice(0, 7);
            const count = counts.get(month);
            if (count !== undefined) counts.set(month, count + 1);
          }
          if (commits.length < PAGE_SIZE) break;
        }
      }),
    );
    return [...counts].map(([month, commits]) => ({ month, commits }));
  });
}
