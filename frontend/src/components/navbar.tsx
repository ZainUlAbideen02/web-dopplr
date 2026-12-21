"use client";

import { ArrowUpRight, AudioLines, Menu, X } from "lucide-react";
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
    let active = true;
    if (!localStorage.getItem("dopplr_token")) {
      queueMicrotask(() => setAuthenticated(false));
      return;
    }
    void api<{ role: string }>("/users/me").then((result) => {
      if (!active) return;
      if (result.ok) {
        setAuthenticated(true);
        setAdmin(result.data.role === "admin");
      } else {
        // api() clears invalid credentials on 401. A cancelled request or
        // temporary network failure must not log out an otherwise valid user.
        setAuthenticated(false);
      }
    });
    return () => { active = false; };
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
    <header id="top" className="container">
      <nav className="nav" aria-label="Primary navigation">
        <Link className="wordmark" href="/" aria-label="DOPPLR home">
          <span className="wordmark-mark"><AudioLines size={34} strokeWidth={2.4} aria-hidden="true" /></span>
          DOPPLR
        </Link>
        <div className="nav-links">
          <Link className="nav-link" href="/#how-it-works">Workflow</Link>
          <a className="nav-link" href="/model">Model</a>
          <a className="nav-link" href="/research">Research</a>
          {authenticated ? (
            <>
              <Link className="nav-link" href="/dashboard">Dashboard</Link>
              {admin && <Link className="nav-link" href="/admin">Admin</Link>}
              <button className="nav-link" type="button" style={{ background:"none", border:0, cursor:"pointer" }}
                onClick={() => { clearSession(); router.push("/"); }}>Logout</button>
            </>
          ) : <a className="nav-link" href="/login">Sign in <ArrowUpRight size={17} aria-hidden="true" /></a>}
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
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        {open && (
          <div className="mobile-navigation" id="mobile-navigation" ref={menuRef}>
            <Link href="/#how-it-works" onClick={() => setOpen(false)}>Workflow</Link>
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
