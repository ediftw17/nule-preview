"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, MapPin, Share2 } from "lucide-react";

interface UrlInputProps {
  onSubmit: (url: string, sourceType: SourceType) => void;
}

export type SourceType = "gbp" | "facebook" | "website";

function detectSource(url: string): SourceType | null {
  if (!url || url.length < 5) return null;
  const lower = url.toLowerCase();
  if (lower.includes("google.com/maps") || lower.includes("g.co/maps") || lower.includes("goo.gl/maps")) return "gbp";
  if (lower.includes("facebook.com") || lower.includes("fb.com") || lower.includes("fb.me")) return "facebook";
  if (lower.includes(".") && lower.length > 4) return "website";
  return null;
}

const sourceLabels: Record<SourceType, { label: string; Icon: typeof Globe }> = {
  gbp: { label: "Google Business", Icon: MapPin },
  facebook: { label: "Facebook", Icon: Share2 },
  website: { label: "Website", Icon: Globe },
};

export default function UrlInput({ onSubmit }: UrlInputProps) {
  const [url, setUrl] = useState("");
  const [focused, setFocused] = useState(false);

  const source = detectSource(url);

  const handleSubmit = useCallback(() => {
    if (!source || !url.trim()) return;
    onSubmit(url.trim(), source);
  }, [url, source, onSubmit]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSubmit();
  };

  return (
    <div style={{ width: "100%", maxWidth: "640px", margin: "0 auto" }}>
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          padding: "1rem 1.25rem",
          background: "rgba(245,245,245,0.03)",
          border: `1px solid ${focused ? "rgba(245,245,245,0.15)" : "var(--border)"}`,
          borderRadius: "12px",
          transition: "border-color 0.3s ease",
        }}
      >
        <Globe size={18} style={{ color: "var(--fg-subtle)", flexShrink: 0 }} />

        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={handleKeyDown}
          placeholder="google.com/maps/place/your-business..."
          style={{
            flex: 1,
            background: "none",
            border: "none",
            outline: "none",
            color: "var(--fg)",
            fontSize: "0.9375rem",
            fontFamily: "inherit",
            letterSpacing: "-0.01em",
          }}
        />

        <AnimatePresence>
          {source && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", bounce: 0.4, duration: 0.5 }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.375rem",
                padding: "0.25rem 0.625rem",
                background: "rgba(245,245,245,0.06)",
                borderRadius: "6px",
                flexShrink: 0,
              }}
            >
              {(() => {
                const { label, Icon } = sourceLabels[source];
                return (
                  <>
                    <Icon size={12} style={{ color: "var(--fg-muted)" }} />
                    <span style={{ fontSize: "0.6875rem", color: "var(--fg-muted)", letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
                      {label}
                    </span>
                  </>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p style={{
        fontSize: "0.6875rem",
        color: "var(--fg-subtle)",
        textAlign: "center",
        marginTop: "0.75rem",
        letterSpacing: "0.02em",
      }}>
        Also works with Facebook pages and existing websites
      </p>

      <div style={{ display: "flex", justifyContent: "center", marginTop: "1.5rem" }}>
        <motion.button
          onClick={handleSubmit}
          disabled={!source}
          whileTap={{ scale: 0.97 }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.85rem 2.25rem",
            background: source ? "var(--fg)" : "rgba(245,245,245,0.1)",
            color: source ? "var(--bg)" : "var(--fg-subtle)",
            fontSize: "0.875rem",
            fontWeight: 500,
            letterSpacing: "0.02em",
            border: "none",
            cursor: source ? "pointer" : "not-allowed",
            fontFamily: "inherit",
            transition: "background 0.3s ease, color 0.3s ease",
          }}
        >
          Build My Preview
          <span style={{ fontSize: "1rem" }}>&rarr;</span>
        </motion.button>
      </div>
    </div>
  );
}
