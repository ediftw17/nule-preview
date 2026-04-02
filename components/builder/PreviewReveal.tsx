"use client";

import { motion } from "framer-motion";
import { ExternalLink, ArrowRight } from "lucide-react";
import { GrainGradient } from "@paper-design/shaders-react";
import { TextScramble } from "@/components/ui/text-scramble";

interface PreviewRevealProps {
  subdomain: string;
  previewHtml: string;
  liveUrl?: string;
}

export default function PreviewReveal({ subdomain, previewHtml, liveUrl }: PreviewRevealProps) {
  const fullUrl = liveUrl || `${subdomain}.nule.io`;
  const displayUrl = fullUrl.replace(/^https?:\/\//, "");

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      display: "flex",
      flexDirection: "column",
      zIndex: 10,
      overflow: "hidden",
    }}>
      {/* Grain gradient background — full viewport */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
        style={{ position: "absolute", inset: 0, zIndex: 0 }}
      >
        <GrainGradient
          style={{ height: "100%", width: "100%" }}
          colorBack="hsl(0, 0%, 0%)"
          softness={0.76}
          intensity={0.45}
          noise={0}
          shape="corners"
          speed={1}
          colors={["hsl(14, 100%, 57%)", "hsl(45, 100%, 51%)", "hsl(340, 82%, 52%)"]}
        />
        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.7)" }} />
      </motion.div>

      {/* Content — above gradient */}
      <div style={{
        position: "relative",
        zIndex: 1,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        padding: "1rem 2rem",
      }}>
        {/* Top: CTA + URL bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            marginBottom: "1rem",
            flexWrap: "wrap",
            flexShrink: 0,
          }}
        >
          <div>
            <h2 style={{
              fontSize: "1.25rem",
              fontWeight: 500,
              letterSpacing: "-0.02em",
              margin: 0,
            }}>
              Your site is ready.
            </h2>
            <p style={{
              fontSize: "0.8125rem",
              color: "var(--fg-muted)",
              margin: "0.25rem 0 0",
            }}>
              Live preview at {displayUrl}
            </p>
          </div>

          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
          }}>
            <button
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.625rem 1.5rem",
                border: "1px solid var(--border)",
                background: "none",
                color: "var(--fg-muted)",
                fontSize: "0.8125rem",
                fontWeight: 500,
                cursor: "pointer",
                fontFamily: "inherit",
                borderRadius: "6px",
              }}
            >
              Edit details
            </button>
            <a
              href="https://nule.io/#contact"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.625rem 1.5rem",
                background: "var(--fg)",
                color: "var(--bg)",
                fontSize: "0.8125rem",
                fontWeight: 500,
                textDecoration: "none",
                borderRadius: "6px",
              }}
            >
              Make it mine <ArrowRight size={13} />
            </a>
          </div>
        </motion.div>

        {/* URL bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            padding: "0.5rem 1rem",
            background: "rgba(245,245,245,0.03)",
            border: "1px solid var(--border)",
            borderRadius: "10px 10px 0 0",
            borderBottom: "none",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", gap: "6px" }}>
            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "rgba(245,245,245,0.08)" }} />
            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "rgba(245,245,245,0.08)" }} />
            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "rgba(245,245,245,0.08)" }} />
          </div>
          <div style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
          }}>
            <span style={{
              fontSize: "0.75rem",
              color: "var(--fg-muted)",
              letterSpacing: "-0.01em",
              fontFamily: "var(--font-geist-mono, monospace)",
            }}>
              <TextScramble text={displayUrl} />
            </span>
            <a href={fullUrl.startsWith("http") ? fullUrl : `https://${fullUrl}`} target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center" }}>
              <ExternalLink size={11} style={{ color: "var(--fg-subtle)" }} />
            </a>
          </div>
          <div style={{ width: "54px" }} />
        </motion.div>

        {/* Preview frame — fills remaining space */}
        <motion.div
          initial={{ clipPath: "inset(40% 40% 40% 40%)" }}
          animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
          style={{
            flex: 1,
            border: "1px solid var(--border)",
            borderTop: "none",
            borderRadius: "0 0 12px 12px",
            overflow: "hidden",
            background: "#fff",
            minHeight: 0,
          }}
        >
          <iframe
            srcDoc={previewHtml}
            title="Site preview"
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              display: "block",
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}
