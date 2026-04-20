"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Loader2 } from "lucide-react";

interface SubdomainPickerProps {
  suggestedName: string;
  onClaim: (subdomain: string) => void;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 63);
}

export default function SubdomainPicker({ suggestedName, onClaim }: SubdomainPickerProps) {
  const [subdomain, setSubdomain] = useState(slugify(suggestedName));
  const [status, setStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const checkAvailability = useCallback(async (name: string) => {
    if (name.length < 3) {
      setStatus("idle");
      return;
    }
    setStatus("checking");
    setSuggestion(null);

    // TODO: Replace with real API call to /api/subdomain/check
    await new Promise((r) => setTimeout(r, 600));

    // For now, simulate - most subdomains are available
    const reserved = ["www", "api", "admin", "app", "mail", "nule", "preview"];
    if (reserved.includes(name)) {
      setStatus("taken");
      setSuggestion(`${name}-site`);
    } else {
      setStatus("available");
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      checkAvailability(subdomain);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [subdomain, checkAvailability]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 63);
    setSubdomain(val);
  };

  const handleClaim = () => {
    if (status === "available" && subdomain.length >= 3) {
      onClaim(subdomain);
    }
  };

  return (
    <div style={{ width: "100%", maxWidth: "520px", margin: "0 auto", textAlign: "center" }}>
      <h2 style={{
        fontSize: "clamp(1.5rem, 3vw, 2rem)",
        fontWeight: 300,
        letterSpacing: "-0.03em",
        marginBottom: "2rem",
        color: "var(--fg)",
      }}>
        Claim your address
      </h2>

      <div style={{
        display: "flex",
        alignItems: "baseline",
        justifyContent: "center",
        gap: "0",
        fontSize: "clamp(1.125rem, 2.5vw, 1.5rem)",
        fontWeight: 400,
        letterSpacing: "-0.02em",
      }}>
        <input
          type="text"
          value={subdomain}
          onChange={handleChange}
          onKeyDown={(e) => e.key === "Enter" && handleClaim()}
          autoFocus
          style={{
            background: "none",
            border: "none",
            borderBottom: "2px solid rgba(245,245,245,0.2)",
            outline: "none",
            color: "var(--fg)",
            fontSize: "inherit",
            fontWeight: "inherit",
            letterSpacing: "inherit",
            fontFamily: "inherit",
            textAlign: "center",
            width: `${Math.max(subdomain.length + 1, 8)}ch`,
            maxWidth: "300px",
            padding: "0.25rem 0.25rem",
            transition: "border-color 0.3s ease",
          }}
        />
        <span style={{ color: "var(--fg-muted)", flexShrink: 0 }}>.nule.io</span>
      </div>

      {/* Status indicator */}
      <div style={{ minHeight: "2rem", marginTop: "1rem" }}>
        <AnimatePresence mode="wait">
          {status === "checking" && (
            <motion.div
              key="checking"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <Loader2 size={14} style={{ color: "var(--fg-muted)" }} />
              </motion.div>
              <span style={{ fontSize: "0.8125rem", color: "var(--fg-muted)" }}>Checking...</span>
            </motion.div>
          )}

          {status === "available" && (
            <motion.div
              key="available"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", bounce: 0.4, duration: 0.5 }}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
            >
              <Check size={14} style={{ color: "#4ade80" }} />
              <span style={{ fontSize: "0.8125rem", color: "#4ade80" }}>Available</span>
            </motion.div>
          )}

          {status === "taken" && (
            <motion.div
              key="taken"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", flexWrap: "wrap" }}
            >
              <X size={14} style={{ color: "#f87171" }} />
              <span style={{ fontSize: "0.8125rem", color: "#f87171" }}>Taken</span>
              {suggestion && (
                <button
                  onClick={() => setSubdomain(suggestion)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--fg-muted)",
                    fontSize: "0.8125rem",
                    cursor: "pointer",
                    textDecoration: "underline",
                    fontFamily: "inherit",
                    padding: 0,
                  }}
                >
                  try {suggestion}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <motion.button
        onClick={handleClaim}
        disabled={status !== "available"}
        whileTap={status === "available" ? { scale: 0.97 } : undefined}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.5rem",
          padding: "0.85rem 2.25rem",
          marginTop: "1.5rem",
          background: status === "available" ? "var(--fg)" : "rgba(245,245,245,0.1)",
          color: status === "available" ? "var(--bg)" : "var(--fg-subtle)",
          fontSize: "0.875rem",
          fontWeight: 500,
          border: "none",
          cursor: status === "available" ? "pointer" : "not-allowed",
          fontFamily: "inherit",
          transition: "background 0.3s ease, color 0.3s ease",
        }}
      >
        Claim & Build
        <span style={{ fontSize: "1rem" }}>&rarr;</span>
      </motion.button>

      <p style={{
        fontSize: "0.6875rem",
        color: "var(--fg-subtle)",
        marginTop: "1rem",
        letterSpacing: "0.02em",
      }}>
        You can add a custom domain later
      </p>
    </div>
  );
}
