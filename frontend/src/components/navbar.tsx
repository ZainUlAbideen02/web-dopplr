import { AudioLines, Menu } from "lucide-react";
import Link from "next/link";

export function Navbar() {
  return (
    <header className="container">
      <nav className="nav" aria-label="Primary navigation">
        <Link className="wordmark" href="/" aria-label="DOPPLR home">
          <span className="wordmark-mark"><AudioLines size={16} aria-hidden="true" /></span>
          DOPPLR
        </Link>
        <div className="nav-links">
          <a className="nav-link" href="/model">Model</a>
          <a className="nav-link" href="/research">Research</a>
          <a className="nav-link" href="/login">Sign in</a>
        </div>
        <a className="button button-secondary mobile-menu" href="/model" aria-label="Open model page">
          <Menu size={18} aria-hidden="true" />
        </a>
      </nav>
    </header>
  );
}
