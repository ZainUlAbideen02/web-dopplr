"use client";

import { useEffect, useState } from "react";

export type ServiceStatus = "loading" | "ready" | "unavailable";

export function useServiceHealth(url: string) {
  const [status, setStatus] = useState<ServiceStatus>("loading");

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const response = await fetch(url, { cache: "no-store" });
        if (active) setStatus(response.ok ? "ready" : "unavailable");
      } catch {
        if (active) setStatus("unavailable");
      }
    };
    void check();
    return () => { active = false; };
  }, [url]);

  return status;
}
