"use client";

import { AudioLines, Menu } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clearSession, api } from "@/lib/api";

export function Navbar() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("dopplr_token")) {
      queueMicrotask(() => setAuthenticated(false));
      return;
    }
    void api<{ role: string }>("/users/me").then((result) => {
      if (result.ok) {
        setAuthenticated(true);
        setAdmin(result.data.role === "admin");
      } else {
        clearSession();
        setAuthenticated(false);
      }
    });
  }, []);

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
          {authenticated ? (
            <>
              <Link className="nav-link" href="/dashboard">Dashboard</Link>
              {admin && <Link className="nav-link" href="/admin">Admin</Link>}
              <button className="nav-link" type="button" style={{ background:"none", border:0, cursor:"pointer" }}
                onClick={() => { clearSession(); router.push("/"); }}>Logout</button>
            </>
          ) : <a className="nav-link" href="/login">Sign in</a>}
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
            {authenticated ? (
              <>
                <Link href="/dashboard" onClick={() => setOpen(false)}>Dashboard</Link>
                {admin && <Link href="/admin" onClick={() => setOpen(false)}>Admin</Link>}
                <button type="button" onClick={() => { clearSession(); router.push("/"); }}>Logout</button>
              </>
            ) : <Link href="/login" onClick={() => setOpen(false)}>Sign in</Link>}
          </div>
        )}
      </nav>
    </header>
  );
}
