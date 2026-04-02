"use client";

import { motion } from "framer-motion";
import { ExternalLink, ArrowRight } from "lucide-react";
import { TextScramble } from "@/components/ui/text-scramble";

interface PreviewRevealProps {
  subdomain: string;
  previewHtml: string;
}

export default function PreviewReveal({ subdomain, previewHtml }: PreviewRevealProps) {
  const fullUrl = `${subdomain}.nule.io`;

  return (
    <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto" }}>
      {/* URL bar */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.75rem",
          marginBottom: "1.5rem",
          padding: "0.625rem 1.25rem",
          background: "rgba(245,245,245,0.03)",
          border: "1px solid var(--border)",
          borderRadius: "8px",
          width: "fit-content",
          margin: "0 auto 1.5rem",
        }}
      >
        <span style={{
          fontSize: "0.875rem",
          color: "var(--fg-muted)",
          letterSpacing: "-0.01em",
          fontFamily: "var(--font-geist-mono, monospace)",
        }}>
          <TextScramble text={fullUrl} />
        </span>
        <ExternalLink size={13} style={{ color: "var(--fg-subtle)" }} />
      </motion.div>

      {/* Preview frame */}
      <motion.div
        initial={{ clipPath: "inset(45% 45% 45% 45% round 12px)" }}
        animate={{ clipPath: "inset(0% 0% 0% 0% round 12px)" }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
        style={{
          border: "1px solid var(--border)",
          borderRadius: "12px",
          overflow: "hidden",
          background: "#fff",
        }}
      >
        <iframe
          srcDoc={previewHtml}
          title="Site preview"
          style={{
            width: "100%",
            height: "600px",
            border: "none",
            display: "block",
          }}
        />
      </motion.div>

      {/* CTA section */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        style={{
          textAlign: "center",
          marginTop: "3rem",
        }}
      >
        <h2 style={{
          fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
          fontWeight: 300,
          letterSpacing: "-0.03em",
          marginBottom: "0.75rem",
        }}>
          Your site is ready.
        </h2>
        <p style={{
          fontSize: "0.9375rem",
          color: "var(--fg-muted)",
          marginBottom: "2rem",
          lineHeight: 1.6,
        }}>
          This is a live preview at {fullUrl}. Like what you see?
        </p>

        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "1rem",
          flexWrap: "wrap",
        }}>
          <a
            href="https://nule.io/#contact"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.85rem 2.25rem",
              background: "var(--fg)",
              color: "var(--bg)",
              fontSize: "0.875rem",
              fontWeight: 500,
              textDecoration: "none",
            }}
          >
            Make it mine <ArrowRight size={14} />
          </a>
          <button
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.85rem 2.25rem",
              border: "1px solid var(--border)",
              background: "none",
              color: "var(--fg-muted)",
              fontSize: "0.875rem",
              fontWeight: 500,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Edit details
          </button>
        </div>
      </motion.div>
    </div>
  );
}
