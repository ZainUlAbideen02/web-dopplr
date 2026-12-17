"use client";

import { AudioLines, Menu } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    const closeOnWide = () => {
      if (window.innerWidth > 860) setOpen(false);
    };
    window.addEventListener("resize", closeOnWide);
    return () => window.removeEventListener("resize", closeOnWide);
  }, []);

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
        <button
          ref={buttonRef}
          className="button button-secondary mobile-menu"
          type="button"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen((value) => !value)}
        >
          <Menu size={18} aria-hidden="true" />
        </button>
        {open && (
          <div className="mobile-navigation" id="mobile-navigation" ref={menuRef}>
            <Link href="/model" onClick={() => setOpen(false)}>Model</Link>
            <Link href="/research" onClick={() => setOpen(false)}>Research</Link>
            <Link href="/login" onClick={() => setOpen(false)}>Sign in</Link>
          </div>
        )}
      </nav>
    </header>
  );
}
