import Header from "./components/Header";
import Footer from "./components/Footer";
import CommitStats from "./components/CommitStats";
import IssueStats from "./components/IssueStats";
import PackageCard, {
  type PackageInfo,
  type PackageStats,
} from "./components/PackageCard";
import packages from "./data/packages.json";
import packageStats from "./data/package-stats.json";
import "./App.css";

const PACKAGES: PackageInfo[] = packages;
const STATS: Record<string, PackageStats | undefined> = packageStats;

function App() {
  return (
    <div className="app-page">
      <Header />
      <main className="app-content">
        <h1 className="visually-hidden">Studio Toolkit packages</h1>
        <section className="package-cards" aria-label="Packages">
          {PACKAGES.map((info) => (
            <PackageCard key={info.name} info={info} stats={STATS[info.name]} />
          ))}
        </section>
        <IssueStats />
        <CommitStats />
      </main>
      <Footer />
    </div>
  );
}

export default App;
