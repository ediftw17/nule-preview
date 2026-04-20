"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TextScramble } from "@/components/ui/text-scramble";
import { Terminal, Check, X, Play, Layers, Zap, Eye, Loader2, ExternalLink, Search, Monitor, Smartphone, ArrowLeft, Send, RefreshCw, FolderOpen, Crosshair, Plus, FileText } from "lucide-react";
import type { SearchResult } from "@/app/api/search/route";
import type { BuiltSite } from "@/app/api/sites/route";

type Step = "launch" | "searching" | "queue" | "building" | "workspace";

const NICHES = ["hvac", "dental", "plumbing", "law", "auto", "roofing", "landscaping", "electrical", "pest control", "chiropractic"];

const stepTransition = {
  initial: { opacity: 0, scale: 0.97, filter: "blur(6px)" },
  animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, scale: 0.97, filter: "blur(6px)" },
  transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
};

// --- Pill selector (numbers) ---

function PillSelector({
  label,
  icon,
  options,
  value,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  options: number[];
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <span style={{ color: "var(--fg-muted)", display: "flex" }}>{icon}</span>
        <span style={{ fontSize: "0.75rem", color: "var(--fg-muted)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
          {label}
        </span>
      </div>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        {options.map(opt => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              border: `1px solid ${value === opt ? "rgba(245,245,245,0.25)" : "var(--border)"}`,
              background: value === opt ? "rgba(245,245,245,0.08)" : "transparent",
              color: value === opt ? "var(--fg)" : "var(--fg-muted)",
              fontSize: "1.125rem",
              fontWeight: value === opt ? 500 : 400,
              cursor: "pointer",
              fontFamily: "inherit",
              transition: "all 0.2s",
            }}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

// --- Niche pill (no color) ---

function NichePill({ niche, selected, onClick }: { niche: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "0.375rem 0.875rem",
        borderRadius: "20px",
        border: `1px solid ${selected ? "rgba(245,245,245,0.3)" : "var(--border)"}`,
        background: selected ? "rgba(245,245,245,0.08)" : "transparent",
        color: selected ? "var(--fg)" : "var(--fg-muted)",
        fontSize: "0.75rem",
        fontWeight: selected ? 500 : 400,
        cursor: "pointer",
        fontFamily: "inherit",
        transition: "all 0.2s",
        textTransform: "capitalize",
      }}
    >
      {niche}
    </button>
  );
}

// --- Preview overlay ---

function PreviewOverlay({
  business,
  previewHtml,
  loading,
  onClose,
}: {
  business: SearchResult;
  previewHtml: string;
  loading: boolean;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        flexDirection: "column",
        background: "rgba(0,0,0,0.85)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      }}
    >
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0.75rem 1.25rem",
        borderBottom: "1px solid rgba(245,245,245,0.08)",
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span style={{ fontSize: "0.875rem", fontWeight: 500 }}>{business.name}</span>
          {business.website && (
            <a
              href={business.website.startsWith("http") ? business.website : `https://${business.website}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "flex", alignItems: "center", color: "var(--fg-subtle)" }}
            >
              <ExternalLink size={12} />
            </a>
          )}
        </div>
        <button
          onClick={onClose}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.375rem",
            padding: "0.375rem 0.75rem",
            background: "rgba(245,245,245,0.06)",
            border: "1px solid var(--border)",
            color: "var(--fg-muted)",
            fontSize: "0.75rem",
            cursor: "pointer",
            borderRadius: "6px",
            fontFamily: "inherit",
          }}
        >
          <X size={12} /> Close
        </button>
      </div>

      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "0.5rem 1rem",
        background: "rgba(245,245,245,0.02)",
        borderBottom: "1px solid rgba(245,245,245,0.06)",
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", gap: "6px", marginRight: "1rem" }}>
          <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "rgba(245,245,245,0.08)" }} />
          <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "rgba(245,245,245,0.08)" }} />
          <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "rgba(245,245,245,0.08)" }} />
        </div>
        <span style={{
          fontSize: "0.75rem",
          color: "var(--fg-muted)",
          fontFamily: "var(--font-geist-mono, monospace)",
        }}>
          <TextScramble text={`${business.id}.nule.io`} />
        </span>
      </div>

      <div style={{ flex: 1, minHeight: 0 }}>
        {loading ? (
          <div style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
            gap: "1rem",
          }}>
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
              <Loader2 size={24} style={{ color: "var(--fg-muted)" }} />
            </motion.div>
            <p style={{ fontSize: "0.8125rem", color: "var(--fg-muted)" }}>
              Generating preview for {business.name}...
            </p>
          </div>
        ) : (
          <motion.div
            initial={{ clipPath: "inset(30% 30% 30% 30%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            style={{ height: "100%" }}
          >
            <iframe
              srcDoc={previewHtml}
              title={`Preview: ${business.name}`}
              style={{ width: "100%", height: "100%", border: "none", display: "block", background: "#fff" }}
            />
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

// --- Business card ---

function BusinessCard({
  biz,
  selected,
  onToggle,
  onPreview,
}: {
  biz: SearchResult;
  selected: boolean;
  onToggle: () => void;
  onPreview: () => void;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      onClick={onToggle}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "1rem",
        padding: "1rem 1.25rem",
        background: selected ? "rgba(245,245,245,0.04)" : "rgba(245,245,245,0.01)",
        border: `1px solid ${selected ? "rgba(245,245,245,0.15)" : "var(--border)"}`,
        borderRadius: "12px",
        cursor: "pointer",
        transition: "all 0.2s",
        userSelect: "none",
      }}
    >
      <div style={{
        width: "20px",
        height: "20px",
        borderRadius: "6px",
        border: `1.5px solid ${selected ? "rgba(245,245,245,0.5)" : "rgba(245,245,245,0.2)"}`,
        background: selected ? "rgba(245,245,245,0.15)" : "transparent",
        flexShrink: 0,
        marginTop: "2px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "all 0.2s",
      }}>
        {selected && <Check size={12} style={{ color: "var(--fg)" }} />}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem", flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.9375rem", fontWeight: 500, letterSpacing: "-0.01em" }}>
            {biz.name}
          </span>
          {biz.rating > 0 && (
            <span style={{ fontSize: "0.6875rem", color: "var(--fg-subtle)" }}>
              ★ {biz.rating}{biz.reviewCount > 0 ? ` (${biz.reviewCount.toLocaleString()})` : ""}
            </span>
          )}
        </div>
        <p style={{ fontSize: "0.75rem", color: "var(--fg-muted)", margin: 0, lineHeight: 1.5 }}>
          {biz.address || biz.website || "No website found"}
        </p>
        {biz.pitchAngle && (
          <p style={{ fontSize: "0.6875rem", color: "var(--fg-subtle)", margin: "0.25rem 0 0", lineHeight: 1.4 }}>
            {biz.pitchAngle}
          </p>
        )}
      </div>

      <button
        onClick={(e) => { e.stopPropagation(); onPreview(); }}
        title="Preview site"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.25rem",
          padding: "0.375rem 0.625rem",
          background: "rgba(245,245,245,0.04)",
          border: "1px solid var(--border)",
          color: "var(--fg-muted)",
          fontSize: "0.6875rem",
          cursor: "pointer",
          borderRadius: "5px",
          fontFamily: "inherit",
          flexShrink: 0,
          transition: "all 0.2s",
        }}
      >
        <Eye size={11} /> Preview
      </button>
    </motion.div>
  );
}

// --- Skeleton status text ---

const SKELETON_PHASES = ["Researching business...", "Mining reviews...", "Building structure...", "Writing content...", "Assembling site...", "Running QA..."];
function SkeletonStatusText() {
  const [idx, setIdx] = React.useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % SKELETON_PHASES.length), 3000);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={{ position: "absolute", bottom: "2rem", left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <motion.p
        key={idx}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        style={{ fontSize: "0.75rem", color: "rgba(245,245,245,0.25)", letterSpacing: "0.1em", textTransform: "uppercase", margin: 0 }}
      >
        {SKELETON_PHASES[idx]}
      </motion.p>
    </div>
  );
}

// --- Group consecutive similar log lines ---

function groupLogLines(lines: string[]): string[] {
  const result: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^🔍 Fetch|^Fetching https?:/i.test(line)) {
      let count = 1;
      while (i + count < lines.length && /^🔍 Fetch|^Fetching https?:/i.test(lines[i + count])) count++;
      result.push(count > 1 ? `🔍 Fetching content (${count} sources)` : line);
      i += count;
    } else if (/^🔍 Search|^Searching /i.test(line)) {
      let count = 1;
      while (i + count < lines.length && /^🔍 Search|^Searching /i.test(lines[i + count])) count++;
      result.push(count > 1 ? `🔍 Searching (${count} queries)` : line);
      i += count;
    } else if (/^📖 Read|^Reading /i.test(line)) {
      let count = 1;
      while (i + count < lines.length && /^📖 Read|^Reading /i.test(lines[i + count])) count++;
      result.push(count > 1 ? `📖 Reading files (${count} files)` : line);
      i += count;
    } else {
      result.push(line);
      i++;
    }
  }
  return result;
}

// --- Main page ---

export default function BuilderPage() {
  const [step, setStep] = useState<Step>("launch");
  const [niche, setNiche] = useState("hvac");
  const [versions, setVersions] = useState(1);
  const [parallel, setParallel] = useState(1);

  const [businesses, setBusinesses] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [visibleBiz, setVisibleBiz] = useState<SearchResult[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [launching, setLaunching] = useState(false);
  const [buildSlugs, setBuildSlugs] = useState<string[]>([]);
  const [buildLogs, setBuildLogs] = useState<Record<string, string>>({});
  const [buildDone, setBuildDone] = useState<Record<string, boolean>>({});
  const [buildDeployUrls, setBuildDeployUrls] = useState<Record<string, string>>({});
  const [revealPhases, setRevealPhases] = useState<Record<string, number>>({});
  const revealTimers = useRef<Record<string, ReturnType<typeof setInterval>>>({});
  const logEndRef = useRef<HTMLDivElement>(null);

  // Preview state
  const [previewBiz, setPreviewBiz] = useState<SearchResult | null>(null);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);

  // Workspace state
  const [activeSite, setActiveSite] = useState<string>("");
  const [siteFilter, setSiteFilter] = useState<string>("");
  const [builtSites, setBuiltSites] = useState<BuiltSite[]>([]);
  const [workspaceDevice, setWorkspaceDevice] = useState<"desktop" | "mobile">("desktop");
  const [chatMessages, setChatMessages] = useState<Array<{ role: "user" | "assistant"; text: string }>>([]);
  const [chatInput, setChatInput] = useState("");
  const [iterating, setIterating] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [workspaceView, setWorkspaceView] = useState<"list" | "single">("list");
  const [chatMode, setChatMode] = useState<"plan" | "execute">("execute");
  const [picking, setPicking] = useState(false);
  const [pickedElements, setPickedElements] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<{name: string; type: string; content: string}[]>([]);
  const [previewScale, setPreviewScale] = useState(1);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  const workspaceIframeRef = useRef<HTMLIFrameElement>(null);
  const iteratePollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const logScrollRef = useRef<HTMLDivElement>(null);

  // Poll build logs every 3s while building
  useEffect(() => {
    if (step !== "building" || buildSlugs.length === 0) return;

    const poll = async () => {
      const logs: Record<string, string> = {};
      const done: Record<string, boolean> = {};
      const deployUrls: Record<string, string> = {};
      for (const slug of buildSlugs) {
        try {
          const res = await fetch(`/api/build?slug=${slug}`);
          if (res.ok) {
            const data = await res.json();
            logs[slug] = data.log || "";
            done[slug] = data.done || false;
            if (data.deployUrl) deployUrls[slug] = data.deployUrl;
          }
        } catch { /* skip */ }
      }
      setBuildLogs(logs);
      setBuildDone(done);
      if (Object.keys(deployUrls).length > 0)
        setBuildDeployUrls(prev => ({ ...prev, ...deployUrls }));
      logEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    poll();
    const interval = setInterval(poll, 3000);
    return () => clearInterval(interval);
  }, [step, buildSlugs]);

  // Auto-enter workspace when first build completes
  useEffect(() => {
    if (step !== "building") return;
    for (const slug of buildSlugs) {
      if (buildDone[slug]) {
        // Small delay so user sees the "Site Ready" flash, then morph
        const t = setTimeout(() => enterWorkspace(slug), 1200);
        return () => clearTimeout(t);
      }
    }
  }, [buildDone, buildSlugs, step]);

  // Animate phase reveal when a build first becomes done
  useEffect(() => {
    for (const slug of buildSlugs) {
      if (buildDone[slug] && revealPhases[slug] === undefined) {
        setRevealPhases(prev => ({ ...prev, [slug]: 0 }));
        let phase = 0;
        const timer = setInterval(() => {
          phase++;
          if (phase >= 5) {
            clearInterval(timer);
            delete revealTimers.current[slug];
            setRevealPhases(prev => ({ ...prev, [slug]: 5 }));
          } else {
            setRevealPhases(prev => ({ ...prev, [slug]: phase }));
          }
        }, 320);
        revealTimers.current[slug] = timer;
      }
    }
  }, [buildDone, buildSlugs]);

  // On mount: check for active builds and auto-resume
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/build/active");
        if (!res.ok) return;
        const { active } = await res.json() as { active: string[] };
        if (active.length > 0) {
          setBuildSlugs(active);
          setStep("building");
        }
      } catch { /* no active builds */ }
    })();
  }, []);

  // Animate businesses in one by one
  useEffect(() => {
    if (step !== "searching" || businesses.length === 0) return;
    setVisibleBiz([]);
    businesses.forEach((biz, i) => {
      setTimeout(() => {
        setVisibleBiz(prev => [...prev, biz]);
        if (i === businesses.length - 1) {
          setTimeout(() => {
            setSelected(new Set()); // don't auto-select — let Ed pick
            setStep("queue");
          }, 600);
        }
      }, 200 + i * 300);
    });
  }, [step, businesses]);

  // Fetch built sites when entering workspace
  useEffect(() => {
    if (step !== "workspace") return;
    (async () => {
      try {
        const res = await fetch("/api/sites");
        if (res.ok) {
          const data = await res.json() as { sites: BuiltSite[]; count: number };
          setBuiltSites(data.sites);
        }
      } catch { /* skip */ }
    })();
  }, [step]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Auto-scroll activity feed to bottom
  useEffect(() => {
    if (logScrollRef.current) {
      logScrollRef.current.scrollTop = logScrollRef.current.scrollHeight;
    }
  }, [buildLogs]);

  // Cleanup iterate poll on unmount
  useEffect(() => {
    return () => {
      if (iteratePollRef.current) clearInterval(iteratePollRef.current);
    };
  }, []);

  const handleSearch = useCallback(async () => {
    setSearchError("");
    setSearching(true);
    setStep("searching");

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ niche, count: 10 }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Search failed" }));
        throw new Error(err.error || "Search failed");
      }
      const data = await res.json() as { results: SearchResult[]; count: number };
      setBusinesses(data.results);
      if (data.results.length === 0) {
        setSearchError(`No ${niche} businesses found. Try a different niche.`);
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  }, [niche]);

  const handlePreview = useCallback(async (biz: SearchResult) => {
    setPreviewBiz(biz);
    setPreviewHtml("");
    setPreviewLoading(true);

    try {
      const scrapeRes = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: biz.website }),
      });
      if (!scrapeRes.ok) throw new Error("Scrape failed");
      const { dnaHub } = await scrapeRes.json();

      const genRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dnaHub }),
      });
      if (!genRes.ok) throw new Error("Generate failed");
      const { html } = await genRes.json();

      setPreviewHtml(html);
    } catch {
      setPreviewHtml(`<html><body style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:#666"><p>Preview unavailable for ${biz.name}.</p></body></html>`);
    } finally {
      setPreviewLoading(false);
    }
  }, []);

  const toggleBiz = useCallback((id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const handleLaunch = useCallback(async () => {
    const selectedBiz = businesses.filter(b => selected.has(b.id));
    if (selectedBiz.length === 0) return;

    setLaunching(true);
    const slugs: string[] = [];

    // Write briefs for all selected businesses
    for (const biz of selectedBiz) {
      const dnaHub = {
        name: biz.name,
        category: biz.niche.charAt(0).toUpperCase() + biz.niche.slice(1),
        tagline: `${biz.name} — ${biz.niche} services`,
        phone: biz.phone,
        address: biz.address,
        website: biz.website.replace(/^https?:\/\//, ""),
        rating: biz.rating,
        reviewCount: biz.reviewCount,
        hours: {},
        reviews: [],
        photos: [],
        services: biz.services.slice(0, 4).map(s => ({ name: s, description: "" })),
      };

      try {
        const res = await fetch("/api/brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dnaHub, subdomain: biz.id }),
        });
        if (res.ok) slugs.push(biz.id);
      } catch { /* skip failed briefs */ }
    }

    // Launch Claude builds
    if (slugs.length > 0) {
      try {
        await fetch("/api/build", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slugs, parallel }),
        });
      } catch { /* build launch is fire-and-forget */ }
    }

    setBuildSlugs(slugs);
    setBuildLogs({});
    setBuildDone({});
    setLaunching(false);
    setStep("building");
  }, [businesses, selected, parallel]);

  const handleSendChat = useCallback(async () => {
    const rawMessage = chatInput.trim();
    if (!rawMessage || !activeSite || iterating) return;
    const elementContext = pickedElements.length > 0
      ? `[Selected elements: ${pickedElements.join(", ")}]\n`
      : "";
    const message = elementContext + (chatMode === "plan"
      ? `Plan (don't execute yet, just describe what you'll change): ${rawMessage}`
      : rawMessage);

    setChatMessages(prev => [...prev, { role: "user", text: rawMessage }]);
    setChatInput("");
    setPickedElements([]);
    setAttachments([]);
    setIterating(true);

    try {
      await fetch("/api/iterate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: activeSite, message, mode: chatMode, attachments }),
      });
    } catch {
      setChatMessages(prev => [...prev, { role: "assistant", text: "Failed to start iteration." }]);
      setIterating(false);
      return;
    }

    // Poll until done
    if (iteratePollRef.current) clearInterval(iteratePollRef.current);
    iteratePollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/iterate?slug=${activeSite}`);
        if (!res.ok) return;
        const data = await res.json() as { log: string; running: boolean; done: boolean };
        if (data.done) {
          clearInterval(iteratePollRef.current!);
          iteratePollRef.current = null;
          setIterating(false);
          setReloadKey(k => k + 1);
          // Extract a summary from the log
          const logLines = (data.log || "").split("\n").filter((l: string) => l.trim() && !l.startsWith("[") && !l.includes("ITERATION"));
          const summary = logLines.slice(-3).join(" ").slice(0, 200).trim() || "Site updated.";
          setChatMessages(prev => [...prev, { role: "assistant", text: summary }]);
        }
      } catch { /* keep polling */ }
    }, 2000);
  }, [chatInput, activeSite, iterating, chatMode]);

  const handleChatKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendChat();
    }
  }, [handleSendChat]);

  // Element picker — inject script and listen for picked elements
  useEffect(() => {
    const iframe = workspaceIframeRef.current;
    if (!iframe) return;
    const doc = iframe.contentDocument;
    if (!doc) return;

    // Inject picker script once
    if (!doc.getElementById("__nule_picker__")) {
      const script = doc.createElement("script");
      script.id = "__nule_picker__";
      script.textContent = `
        window.__nulePickerActive = false;
        let __hovered = null;
        document.addEventListener('mouseover', function(e) {
          if (!window.__nulePickerActive) return;
          if (__hovered) __hovered.style.outline = '';
          __hovered = e.target;
          __hovered.style.outline = '2px solid #a78bfa';
        });
        document.addEventListener('mouseout', function(e) {
          if (!window.__nulePickerActive) return;
          if (e.target === __hovered) { e.target.style.outline = ''; __hovered = null; }
        });
        document.addEventListener('click', function(e) {
          if (!window.__nulePickerActive) return;
          e.preventDefault(); e.stopPropagation();
          const el = e.target;
          if (__hovered) { __hovered.style.outline = ''; __hovered = null; }
          const tag = el.tagName.toLowerCase();
          const text = el.innerText?.slice(0, 60) || '';
          const cls = el.className?.toString().slice(0, 40) || '';
          window.__nulePickerActive = false;
          window.parent.postMessage({ type: 'ELEMENT_PICKED', description: tag + (cls ? '.' + cls.split(' ')[0] : '') + (text ? ': "' + text + '"' : '') }, '*');
        });
        window.addEventListener('message', function(e) {
          if (e.data?.type === 'PICK_MODE') {
            window.__nulePickerActive = e.data.active;
            if (!e.data.active && __hovered) { __hovered.style.outline = ''; __hovered = null; }
          }
        });
      `;
      doc.head.appendChild(script);
    }

    // Tell the iframe to activate or deactivate
    iframe.contentWindow?.postMessage({ type: "PICK_MODE", active: picking }, "*");

    if (!picking) return;

    const handler = (e: MessageEvent) => {
      if (e.data?.type === "ELEMENT_PICKED") {
        setPickedElements(prev => [...prev, e.data.description]);
        setPicking(false);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [picking]);

  // ResizeObserver for desktop preview scale
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setPreviewScale(entry.contentRect.width / 1440);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const enterWorkspace = useCallback((slug: string) => {
    setActiveSite(slug);
    setStep("workspace");
    setChatMessages([]);
    setReloadKey(0);
  }, []);

  const selectedCount = selected.size;

  const isWorkspace = step === "workspace";

  return (
    <main style={{
      width: "100vw",
      height: "100svh",
      display: "flex",
      alignItems: "stretch",
      overflow: "hidden",
      position: "relative",
    }}>
      {/* Background — static, no animation */}

      <AnimatePresence mode="popLayout">

        {/* ── PIPELINE (all non-workspace steps) ── */}
        {!isWorkspace && (
          <motion.div
            key="pipeline"
            initial={{ opacity: 0, x: 60, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: -60, scale: 0.96, filter: "blur(4px)" }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] as const }}
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: step === "building" ? "0" : "0 2rem",
              position: "relative",
              zIndex: 1,
            }}
          >
            <div style={{ width: "100%", maxWidth: step === "building" ? "100%" : "640px", display: "flex", flexDirection: "column", height: step === "building" ? "100svh" : "auto" }}>
              <AnimatePresence mode="wait">

                {/* STEP: LAUNCH */}
                {step === "launch" && (
                  <motion.div key="launch" {...stepTransition} style={{ textAlign: "center" }}>
                    <p style={{ fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--fg-muted)", marginBottom: "1.25rem" }}>
                      <TextScramble text="Nule Pipeline" />
                    </p>

                    <h1 style={{
                      fontSize: "clamp(2.5rem, 7vw, 4.5rem)",
                      fontWeight: 300,
                      letterSpacing: "-0.04em",
                      lineHeight: 1.05,
                      margin: "0 0 2.5rem",
                      color: "var(--fg)",
                    }}>
                      Find. Build.<br />Ship.
                    </h1>

                    {/* Niche selector */}
                    <div style={{ marginBottom: "2rem" }}>
                      <p style={{ fontSize: "0.75rem", color: "var(--fg-muted)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.75rem" }}>
                        Niche
                      </p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center" }}>
                        {NICHES.map(n => (
                          <NichePill key={n} niche={n} selected={niche === n} onClick={() => setNiche(n)} />
                        ))}
                      </div>
                    </div>

                    {/* Config selectors */}
                    <div style={{
                      display: "flex",
                      justifyContent: "center",
                      gap: "3rem",
                      marginBottom: "2.5rem",
                    }}>
                      <PillSelector
                        label="Versions"
                        icon={<Layers size={14} />}
                        options={[1, 2, 3]}
                        value={versions}
                        onChange={setVersions}
                      />
                      <PillSelector
                        label="Parallel"
                        icon={<Zap size={14} />}
                        options={[1, 2, 3, 4, 5]}
                        value={parallel}
                        onChange={setParallel}
                      />
                    </div>

                    <motion.button
                      onClick={handleSearch}
                      whileTap={{ scale: 0.97 }}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.625rem",
                        padding: "1rem 2.75rem",
                        background: "var(--fg)",
                        color: "var(--bg)",
                        fontSize: "0.9375rem",
                        fontWeight: 500,
                        letterSpacing: "-0.01em",
                        border: "none",
                        cursor: "pointer",
                        fontFamily: "inherit",
                        borderRadius: "10px",
                      }}
                    >
                      <Search size={15} />
                      Start Pipeline
                    </motion.button>

                    <p style={{ fontSize: "0.6875rem", color: "var(--fg-subtle)", marginTop: "1.5rem", letterSpacing: "0.02em" }}>
                      {versions} version{versions > 1 ? "s" : ""} per site · {parallel} in parallel
                    </p>

                    <div style={{ marginTop: "2rem", paddingTop: "1.5rem", borderTop: "1px solid var(--border)" }}>
                      <button
                        onClick={() => { setStep("workspace"); }}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "var(--fg-muted)",
                          fontSize: "0.8125rem",
                          cursor: "pointer",
                          fontFamily: "inherit",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          padding: "0.25rem 0",
                        }}
                      >
                        <FolderOpen size={14} />
                        Browse built sites
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* STEP: SEARCHING */}
                {step === "searching" && (
                  <motion.div key="searching" {...stepTransition}>
                    <p style={{ fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--fg-muted)", marginBottom: "2rem", textAlign: "center" }}>
                      <TextScramble text={`Searching ${niche} businesses`} />
                    </p>

                    {searchError && (
                      <div style={{ textAlign: "center", marginBottom: "1rem" }}>
                        <p style={{ color: "#f87171", fontSize: "0.875rem" }}>{searchError}</p>
                        <button
                          onClick={() => setStep("launch")}
                          style={{
                            marginTop: "0.75rem",
                            padding: "0.5rem 1rem",
                            background: "transparent",
                            border: "1px solid var(--border)",
                            color: "var(--fg-muted)",
                            fontSize: "0.75rem",
                            cursor: "pointer",
                            borderRadius: "6px",
                            fontFamily: "inherit",
                          }}
                        >
                          Try again
                        </button>
                      </div>
                    )}

                    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                      {visibleBiz.map(biz => (
                        <BusinessCard key={biz.id} biz={biz} selected={false} onToggle={() => {}} onPreview={() => handlePreview(biz)} />
                      ))}
                    </div>

                    {searching && visibleBiz.length === 0 && (
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
                        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                          <Loader2 size={20} style={{ color: "var(--fg-muted)" }} />
                        </motion.div>
                        <p style={{ fontSize: "0.8125rem", color: "var(--fg-muted)" }}>
                          Finding {niche} businesses...
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* STEP: QUEUE */}
                {step === "queue" && (
                  <motion.div key="queue" {...stepTransition}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                      <div>
                        <h2 style={{ fontSize: "1.125rem", fontWeight: 500, letterSpacing: "-0.02em", margin: 0 }}>
                          {businesses.length} business{businesses.length !== 1 ? "es" : ""} found
                        </h2>
                        <p style={{ fontSize: "0.8125rem", color: "var(--fg-muted)", margin: "0.25rem 0 0" }}>
                          {niche} · {versions} version{versions > 1 ? "s" : ""} · {parallel} parallel
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button
                          onClick={() => { setStep("launch"); setBusinesses([]); setVisibleBiz([]); setSelected(new Set()); }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            padding: "0.5rem 0.875rem",
                            background: "transparent",
                            border: "1px solid var(--border)",
                            color: "var(--fg-muted)",
                            fontSize: "0.75rem",
                            cursor: "pointer",
                            borderRadius: "6px",
                            fontFamily: "inherit",
                          }}
                        >
                          <X size={12} style={{ marginRight: "0.375rem" }} /> Reset
                        </button>
                        <button
                          onClick={handleLaunch}
                          disabled={selectedCount === 0 || launching}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.375rem",
                            padding: "0.5rem 1.25rem",
                            background: selectedCount > 0 ? "var(--fg)" : "rgba(245,245,245,0.1)",
                            color: selectedCount > 0 ? "var(--bg)" : "var(--fg-subtle)",
                            fontSize: "0.8125rem",
                            fontWeight: 500,
                            border: "none",
                            cursor: selectedCount > 0 && !launching ? "pointer" : "not-allowed",
                            borderRadius: "6px",
                            fontFamily: "inherit",
                            transition: "all 0.2s",
                          }}
                        >
                          <Play size={12} />
                          {launching ? "Launching..." : `Build ${selectedCount} site${selectedCount !== 1 ? "s" : ""}${versions > 1 ? ` x ${versions}v` : ""}`}
                        </button>
                      </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem", maxHeight: "60vh", overflowY: "auto" }}>
                      {businesses.map(biz => (
                        <BusinessCard
                          key={biz.id}
                          biz={biz}
                          selected={selected.has(biz.id)}
                          onToggle={() => toggleBiz(biz.id)}
                          onPreview={() => handlePreview(biz)}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* STEP: BUILDING */}
                {step === "building" && (
                  <motion.div key="building" style={{ display: "flex", height: "100svh", width: "100%" }}>
                    {/* Left panel — steps list */}
                    <div style={{ width: 360, flexShrink: 0, height: "100%", display: "flex", flexDirection: "column", borderRight: "1px solid rgba(245,245,245,0.07)", background: "rgba(245,245,245,0.01)" }}>
                      {/* Header */}
                      <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid rgba(245,245,245,0.07)", flexShrink: 0 }}>
                        <p style={{ fontSize: "0.625rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(245,245,245,0.3)", margin: 0 }}>Nule Pipeline</p>
                      </div>
                      {/* Scrollable content */}
                      <div style={{ flex: 1, overflowY: "auto", padding: "1.25rem" }}>
                    {buildSlugs.map(slug => {
                      const log = buildLogs[slug] || "";
                      const done = buildDone[slug] || false;

                      const PHASES = [
                        { id: "intake",   label: "Intake",   pattern: /phase 1|intake|brief/i },
                        { id: "research", label: "Research", pattern: /phase 2|research|review|social/i },
                        { id: "build",    label: "Build",    pattern: /phase 3|structure\.html|styles\.css|content\.json/i },
                        { id: "assembly", label: "Assembly", pattern: /phase 4|assembl|merge/i },
                        { id: "qa",       label: "QA",       pattern: /phase 5|qa|audit|score/i },
                      ];

                      let activePhase = -1;
                      for (let p = PHASES.length - 1; p >= 0; p--) {
                        if (PHASES[p].pattern.test(log)) { activePhase = p; break; }
                      }
                      if (log && activePhase === -1) activePhase = 0;

                      const revealPhase = revealPhases[slug] ?? (done ? 5 : -1);
                      const visuallyDone = revealPhase >= 5;
                      const displayPhase = visuallyDone ? activePhase : (revealPhase >= 0 ? revealPhase : activePhase);

                      const progress = visuallyDone ? 100 : displayPhase < 0 ? 0
                        : Math.round(((displayPhase + 0.5) / PHASES.length) * 100);

                      const viewUrl = buildDeployUrls[slug] || `/api/preview/${slug}`;

                      return (
                        <div key={slug} style={{ marginBottom: "2.5rem" }}>

                          {/* Header: slug + pulse + stop */}
                          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "1.75rem" }}>
                            {visuallyDone ? (
                              <Check size={13} style={{ color: "#4ade80" }} />
                            ) : (
                              <motion.div
                                animate={{ opacity: [0.25, 1, 0.25] }}
                                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                                style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--fg)", flexShrink: 0 }}
                              />
                            )}
                            <span style={{ fontSize: "1rem", fontWeight: 500, letterSpacing: "-0.025em" }}>{slug}</span>
                            {visuallyDone && (
                              <span style={{ fontSize: "0.5875rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "#4ade80" }}>
                                Complete
                              </span>
                            )}
                            {!visuallyDone && (
                              <button
                                onClick={async () => { await fetch(`/api/build?slug=${slug}`, { method: "DELETE" }); }}
                                style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.25rem", padding: "0.25rem 0.625rem", background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.18)", color: "#f87171", fontSize: "0.625rem", cursor: "pointer", borderRadius: "5px", fontFamily: "inherit" }}
                              >
                                <X size={9} /> Stop
                              </button>
                            )}
                          </div>

                          {/* Phase track */}
                          <div style={{ display: "flex", alignItems: "flex-start", marginBottom: "0.875rem" }}>
                            {PHASES.map((phase, idx) => {
                              let status: "done" | "active" | "pending" = "pending";
                              if (visuallyDone || idx < revealPhase) status = "done";
                              else if (idx === revealPhase) status = "active";
                              const isLast = idx === PHASES.length - 1;
                              return (
                                <React.Fragment key={phase.id}>
                                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem", flexShrink: 0 }}>
                                    <div style={{
                                      width: 26, height: 26, borderRadius: "50%",
                                      background: status === "done" ? "#4ade80" : "transparent",
                                      border: `1.5px solid ${status === "done" ? "#4ade80" : status === "active" ? "rgba(245,245,245,0.6)" : "rgba(245,245,245,0.1)"}`,
                                      display: "flex", alignItems: "center", justifyContent: "center",
                                      transition: "all 0.45s ease",
                                    }}>
                                      {status === "done" && <Check size={11} style={{ color: "#000" }} />}
                                      {status === "active" && (
                                        <motion.div
                                          animate={{ scale: [0.7, 1, 0.7], opacity: [0.4, 1, 0.4] }}
                                          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                                          style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--fg)" }}
                                        />
                                      )}
                                      {status === "pending" && (
                                        <span style={{ fontSize: "0.5625rem", color: "rgba(245,245,245,0.18)", fontFamily: "monospace" }}>
                                          {String(idx + 1).padStart(2, "0")}
                                        </span>
                                      )}
                                    </div>
                                    <span style={{
                                      fontSize: "0.5875rem",
                                      letterSpacing: "0.06em",
                                      textTransform: "uppercase",
                                      color: status === "done" ? "#4ade80" : status === "active" ? "var(--fg)" : "rgba(245,245,245,0.18)",
                                      fontWeight: status === "active" ? 600 : 400,
                                      transition: "all 0.45s ease",
                                      whiteSpace: "nowrap",
                                    }}>
                                      {phase.label}
                                    </span>
                                  </div>
                                  {!isLast && (
                                    <div style={{
                                      flex: 1,
                                      height: 1,
                                      marginTop: 13,
                                      background: visuallyDone || idx < revealPhase
                                        ? "linear-gradient(90deg, #4ade80, rgba(74,222,128,0.3))"
                                        : "rgba(245,245,245,0.07)",
                                      transition: "background 0.5s ease",
                                    }} />
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </div>

                          {/* Progress bar */}
                          <div style={{ height: 2, background: "rgba(245,245,245,0.05)", borderRadius: 1, overflow: "hidden", marginBottom: "1.5rem" }}>
                            <motion.div
                              animate={{ width: `${progress}%` }}
                              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                              style={{ height: "100%", background: visuallyDone ? "#4ade80" : "rgba(245,245,245,0.5)", borderRadius: 1 }}
                            />
                          </div>

                          {/* Done state — two buttons */}
                          {visuallyDone && (
                            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: "1.5rem" }}>
                              <h3 style={{ fontSize: "clamp(1.75rem, 5vw, 2.5rem)", fontWeight: 300, letterSpacing: "-0.04em", margin: "0 0 0.25rem", color: "#4ade80" }}>
                                Site Ready
                              </h3>
                              {buildDeployUrls[slug] && (
                                <p style={{ fontSize: "0.6875rem", color: "var(--fg-muted)", margin: "0 0 1rem", fontFamily: "monospace" }}>
                                  {buildDeployUrls[slug]}
                                </p>
                              )}
                              <div style={{ display: "flex", gap: "0.625rem", alignItems: "center" }}>
                                <button
                                  onClick={() => enterWorkspace(slug)}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "0.5rem",
                                    padding: "0.625rem 1.25rem",
                                    background: "var(--fg)",
                                    color: "var(--bg)",
                                    fontSize: "0.8125rem",
                                    fontWeight: 500,
                                    borderRadius: "8px",
                                    border: "none",
                                    cursor: "pointer",
                                    fontFamily: "inherit",
                                    letterSpacing: "-0.01em",
                                  }}
                                >
                                  <Monitor size={13} /> Open Workspace
                                </button>
                                <a
                                  href={viewUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "0.5rem",
                                    padding: "0.625rem 1.25rem",
                                    background: "transparent",
                                    color: "var(--fg-muted)",
                                    fontSize: "0.8125rem",
                                    fontWeight: 400,
                                    borderRadius: "8px",
                                    border: "1px solid var(--border)",
                                    textDecoration: "none",
                                    letterSpacing: "-0.01em",
                                  }}
                                >
                                  <ExternalLink size={13} /> View Live
                                </a>
                              </div>
                            </motion.div>
                          )}

                          {/* Agent step list — Replit style */}
                          {!visuallyDone && (() => {
                            const lines = groupLogLines(log.split("\n").map(l => l.trim()).filter(l => l.length > 3));
                            const isRunning = !done;

                            type Step = { icon: string; label: string; done: boolean };
                            const steps: Step[] = [];

                            for (const line of lines) {
                              let icon = "◈";
                              let label = line.replace(/^[✓✏⟳🔍🚀📷★↓▶#$\s]+/u, "").slice(0, 90);
                              let isDone = true;

                              if (/^---/.test(line)) continue;
                              if (/BUILD STARTED/i.test(line)) { icon = "▶"; label = "Build started"; }
                              else if (/Phase 1|Intake/i.test(line)) { icon = "📋"; label = "Reading build brief"; }
                              else if (/Phase 2|research|social.profile|review/i.test(line)) { icon = "🔍"; label = line.includes("social") ? "Researching social profiles" : line.includes("review") ? "Compiling reviews" : "Phase 2: Research"; }
                              else if (/✏.*Writing|Editing.*structure/i.test(line)) { icon = "✏"; label = label; }
                              else if (/structure\.html/i.test(line)) { icon = "✏"; label = "Writing HTML structure"; }
                              else if (/styles\.css/i.test(line)) { icon = "✏"; label = "Writing CSS design system"; }
                              else if (/content\.json/i.test(line)) { icon = "✏"; label = "Writing copy & content"; }
                              else if (/assets-manifest/i.test(line)) { icon = "📷"; label = "Downloading photos & assets"; }
                              else if (/index\.html|assembl/i.test(line)) { icon = "🔧"; label = "Assembling index.html"; }
                              else if (/audit|qa|score/i.test(line)) { icon = "★"; label = label; }
                              else if (/deploy|vercel|github/i.test(line)) { icon = "🚀"; label = label; }
                              else if (/Searching|WebSearch|Fetching|WebFetch/i.test(line)) { icon = "🔍"; label = label; }
                              else if (/Reading|📖/i.test(line)) { icon = "📖"; label = label; }
                              else if (/Spawn|Agent/i.test(line)) { icon = "⟳"; label = label; }
                              else if (/^\$/i.test(line)) { icon = "$"; label = label; }
                              else if (/error|failed/i.test(line)) { icon = "✗"; isDone = true; }

                              if (label.trim().length > 2) steps.push({ icon, label: label.trim(), done: isDone });
                            }

                            // Last step gets a spinner if still running
                            const lastIdx = steps.length - 1;

                            return (
                              <div style={{ marginBottom: "1.25rem" }}>
                                <div style={{
                                  border: "1px solid rgba(245,245,245,0.07)",
                                  borderRadius: 10,
                                  overflow: "hidden",
                                  background: "rgba(245,245,245,0.015)",
                                }}>
                                  <div style={{ maxHeight: 280, overflowY: "auto" }} ref={logScrollRef}>
                                    {steps.map((step, i) => {
                                      const isCurrent = isRunning && i === lastIdx;
                                      return (
                                        <motion.div
                                          key={i}
                                          initial={{ opacity: 0, x: -8 }}
                                          animate={{ opacity: 1, x: 0 }}
                                          transition={{ duration: 0.25, delay: 0.03 * Math.min(i, 10) }}
                                          style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "0.625rem",
                                            padding: "0.5rem 0.875rem",
                                            borderBottom: i < steps.length - 1 ? "1px solid rgba(245,245,245,0.04)" : "none",
                                            background: isCurrent ? "rgba(167,139,250,0.04)" : "transparent",
                                          }}
                                        >
                                          {/* Status icon */}
                                          <div style={{ width: 16, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                            {isCurrent ? (
                                              <motion.div
                                                animate={{ rotate: 360 }}
                                                transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
                                                style={{ width: 12, height: 12, borderRadius: "50%", border: "1.5px solid rgba(167,139,250,0.6)", borderTopColor: "#a78bfa" }}
                                              />
                                            ) : step.icon === "✗" ? (
                                              <span style={{ fontSize: "0.625rem", color: "#f87171" }}>✗</span>
                                            ) : (
                                              <Check size={11} style={{ color: "rgba(245,245,245,0.25)" }} />
                                            )}
                                          </div>
                                          {/* Type icon */}
                                          <span style={{ fontSize: "0.625rem", flexShrink: 0, width: 14, textAlign: "center" }}>{step.icon === "$" ? "" : step.icon}</span>
                                          {/* Label */}
                                          <span style={{
                                            fontSize: "0.75rem",
                                            color: isCurrent ? "rgba(245,245,245,0.9)" : "rgba(245,245,245,0.4)",
                                            fontFamily: "inherit",
                                            lineHeight: 1.4,
                                            flex: 1,
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            whiteSpace: "nowrap",
                                          }}>
                                            {step.label}
                                          </span>
                                        </motion.div>
                                      );
                                    })}
                                  </div>

                                  {/* Working footer */}
                                  {isRunning && (
                                    <div style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "0.5rem",
                                      padding: "0.5rem 0.875rem",
                                      borderTop: "1px solid rgba(245,245,245,0.06)",
                                    }}>
                                      <motion.div
                                        animate={{ opacity: [0.3, 1, 0.3] }}
                                        transition={{ duration: 1.4, repeat: Infinity }}
                                        style={{ display: "flex", gap: 3 }}
                                      >
                                        {[0, 1, 2].map(i => (
                                          <div key={i} style={{ width: 3, height: 3, borderRadius: "50%", background: "#a78bfa" }} />
                                        ))}
                                      </motion.div>
                                      <span style={{ fontSize: "0.6875rem", color: "rgba(245,245,245,0.3)" }}>Working</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })}

                      </div>{/* end scrollable */}

                      {/* Bottom: chat input */}
                      <div style={{ borderTop: "1px solid rgba(245,245,245,0.07)", padding: "0.75rem 1rem", flexShrink: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                        <button
                          onClick={() => { setStep("launch"); setBusinesses([]); setVisibleBiz([]); setSelected(new Set()); setBuildSlugs([]); }}
                          style={{ alignSelf: "flex-start", padding: "0.25rem 0.625rem", background: "transparent", border: "1px solid var(--border)", color: "var(--fg-muted)", fontSize: "0.625rem", cursor: "pointer", borderRadius: "5px", fontFamily: "inherit", letterSpacing: "0.04em" }}
                        >
                          New batch
                        </button>
                      </div>
                    </div>{/* end left panel */}

                    {/* Right panel — preview / skeleton */}
                    <div style={{ flex: 1, height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.15)", overflow: "hidden" }}>
                      {(() => {
                        const activeBuildSlug = buildSlugs[0];
                        const isDone = activeBuildSlug && buildDone[activeBuildSlug];
                        if (isDone) {
                          return (
                            <iframe
                              src={`/api/preview/${activeBuildSlug}`}
                              style={{ width: "100%", height: "100%", border: "none", display: "block" }}
                              title="Site preview"
                            />
                          );
                        }
                        return (
                          <div style={{ flex: 1, overflow: "hidden", position: "relative", display: "flex", flexDirection: "column", width: "100%", height: "100%" }}>
                            {/* Skeleton nav */}
                            <div style={{ height: "64px", background: "rgba(245,245,245,0.04)", borderBottom: "1px solid rgba(245,245,245,0.06)", display: "flex", alignItems: "center", padding: "0 2rem", gap: "1rem", flexShrink: 0 }}>
                              <div style={{ width: "120px", height: "20px", borderRadius: "4px", background: "rgba(245,245,245,0.06)" }} />
                              <div style={{ flex: 1 }} />
                              {[80, 60, 70, 90].map((w, i) => (
                                <div key={i} style={{ width: `${w}px`, height: "12px", borderRadius: "3px", background: "rgba(245,245,245,0.05)" }} />
                              ))}
                              <div style={{ width: "120px", height: "36px", borderRadius: "6px", background: "rgba(245,245,245,0.08)" }} />
                            </div>
                            {/* Skeleton hero */}
                            <motion.div
                              animate={{ opacity: [0.4, 0.7, 0.4] }}
                              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                              style={{ flex: "0 0 380px", background: "rgba(245,245,245,0.03)", display: "flex", flexDirection: "column", justifyContent: "center", padding: "3rem 4rem", gap: "1.5rem" }}
                            >
                              <div style={{ width: "60%", height: "48px", borderRadius: "6px", background: "rgba(245,245,245,0.07)" }} />
                              <div style={{ width: "45%", height: "36px", borderRadius: "6px", background: "rgba(245,245,245,0.05)" }} />
                              <div style={{ width: "75%", height: "16px", borderRadius: "3px", background: "rgba(245,245,245,0.04)" }} />
                              <div style={{ width: "60%", height: "16px", borderRadius: "3px", background: "rgba(245,245,245,0.03)" }} />
                              <div style={{ display: "flex", gap: "1rem", marginTop: "0.5rem" }}>
                                <div style={{ width: "160px", height: "48px", borderRadius: "8px", background: "rgba(245,245,245,0.09)" }} />
                                <div style={{ width: "140px", height: "48px", borderRadius: "8px", background: "rgba(245,245,245,0.05)" }} />
                              </div>
                            </motion.div>
                            {/* Skeleton cards */}
                            <motion.div
                              animate={{ opacity: [0.3, 0.6, 0.3] }}
                              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
                              style={{ flex: 1, padding: "2rem 4rem", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem", alignContent: "start" }}
                            >
                              {[0, 1, 2].map(i => (
                                <div key={i} style={{ borderRadius: "12px", background: "rgba(245,245,245,0.04)", overflow: "hidden" }}>
                                  <div style={{ height: "160px", background: "rgba(245,245,245,0.05)" }} />
                                  <div style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                                    <div style={{ height: "18px", width: "70%", borderRadius: "4px", background: "rgba(245,245,245,0.07)" }} />
                                    <div style={{ height: "12px", width: "90%", borderRadius: "3px", background: "rgba(245,245,245,0.04)" }} />
                                    <div style={{ height: "12px", width: "75%", borderRadius: "3px", background: "rgba(245,245,245,0.03)" }} />
                                  </div>
                                </div>
                              ))}
                            </motion.div>
                            {/* Rotating status text */}
                            <SkeletonStatusText />
                          </div>
                        );
                      })()}
                    </div>{/* end right panel */}
                  </motion.div>
                )}

              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* ── WORKSPACE LAYOUT ── */}
        {isWorkspace && (
          <motion.div
            key="workspace"
            style={{ display: "flex", width: "100%", height: "100svh", position: "relative", zIndex: 1 }}
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
          >
            {/* Left sidebar */}
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              style={{
                width: "400px",
                flexShrink: 0,
                height: "100svh",
                display: "flex",
                flexDirection: "column",
                background: "rgba(245,245,245,0.09)",
                borderRight: "1px solid rgba(245,245,245,0.15)",
                position: "relative",
                zIndex: 2,
              }}
            >
              {workspaceView === "list" ? (
                <>
                  {/* List view header */}
                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0 1rem",
                    height: "48px",
                    borderBottom: "1px solid rgba(245,245,245,0.07)",
                    flexShrink: 0,
                  }}>
                    <span style={{ fontSize: "0.875rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--fg-muted)" }}>
                      Workspace
                    </span>
                    <button
                      onClick={() => {
                        setStep("launch");
                        setBusinesses([]);
                        setVisibleBiz([]);
                        setSelected(new Set());
                        setBuildSlugs([]);
                        setChatMessages([]);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.375rem",
                        padding: "0.3125rem 0.625rem",
                        background: "transparent",
                        border: "1px solid var(--border)",
                        color: "var(--fg-muted)",
                        fontSize: "0.875rem",
                        cursor: "pointer",
                        borderRadius: "5px",
                        fontFamily: "inherit",
                        transition: "all 0.2s",
                      }}
                    >
                      <ArrowLeft size={12} /> New Build
                    </button>
                  </div>

                  {/* Activity panel — only when a build is active */}
                  {(() => {
                    const activeBuildSlug = buildSlugs.find(s => !buildDone[s]);
                    if (!activeBuildSlug) return null;
                    const log = buildLogs[activeBuildSlug] || "";
                    const lastLines = log.split("\n").map(l => l.trim()).filter(l => l.length > 3 && !l.startsWith("---")).slice(-4);
                    return (
                      <div style={{
                        flexShrink: 0,
                        borderBottom: "1px solid rgba(245,245,245,0.07)",
                        padding: "0.625rem 1rem",
                        background: "rgba(167,139,250,0.04)",
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", marginBottom: "0.375rem" }}>
                          <motion.div
                            animate={{ opacity: [0.3, 1, 0.3] }}
                            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                            style={{ width: 5, height: 5, borderRadius: "50%", background: "#a78bfa", flexShrink: 0 }}
                          />
                          <span style={{ fontSize: "0.6875rem", letterSpacing: "0.08em", textTransform: "uppercase", color: "#a78bfa" }}>
                            Building {activeBuildSlug}
                          </span>
                        </div>
                        {lastLines.map((line, i) => (
                          <p key={i} style={{
                            margin: 0,
                            fontSize: "0.75rem",
                            color: i === lastLines.length - 1 ? "rgba(245,245,245,0.6)" : "rgba(245,245,245,0.25)",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            lineHeight: 1.5,
                          }}>
                            {line.slice(0, 60)}
                          </p>
                        ))}
                      </div>
                    );
                  })()}

                  {/* Site selector */}
                  <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0.75rem 1rem" }}>
                    <input
                      placeholder="Filter sites..."
                      value={siteFilter}
                      onChange={e => setSiteFilter(e.target.value)}
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        background: "rgba(245,245,245,0.04)",
                        border: "1px solid rgba(245,245,245,0.08)",
                        borderRadius: "6px",
                        padding: "0.375rem 0.625rem",
                        fontSize: "0.875rem",
                        color: "var(--fg-muted)",
                        outline: "none",
                        fontFamily: "inherit",
                        marginBottom: "0.75rem",
                      }}
                    />
                    {builtSites.length === 0 && (
                      <p style={{ fontSize: "0.875rem", color: "var(--fg-subtle)", margin: 0 }}>Loading...</p>
                    )}
                    {(() => {
                      const nicheBadgeStyle: Record<string, React.CSSProperties> = {
                        dental:   { background: "rgba(56,189,248,0.12)",  color: "#38bdf8" },
                        hvac:     { background: "rgba(251,146,60,0.12)",  color: "#fb923c" },
                        plumbing: { background: "rgba(96,165,250,0.12)",  color: "#60a5fa" },
                        law:      { background: "rgba(167,139,250,0.12)", color: "#a78bfa" },
                        auto:     { background: "rgba(251,191,36,0.12)",  color: "#fbbf24" },
                        roofing:  { background: "rgba(52,211,153,0.12)",  color: "#34d399" },
                        other:    { background: "rgba(245,245,245,0.06)", color: "rgba(245,245,245,0.4)" },
                      };

                      const q = siteFilter.toLowerCase();
                      const filtered = builtSites.filter(s =>
                        s.name.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q)
                      );

                      const groups: Record<string, typeof filtered> = {};
                      filtered.forEach(site => {
                        const key = site.niche || "other";
                        if (!groups[key]) groups[key] = [];
                        groups[key].push(site);
                      });

                      return (
                        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                          {Object.entries(groups).map(([niche, sites]) => (
                            <div key={niche}>
                              {sites.length > 1 && (
                                <p style={{
                                  fontSize: "0.75rem",
                                  letterSpacing: "0.08em",
                                  textTransform: "uppercase",
                                  color: "var(--fg-subtle)",
                                  margin: "0 0 0.375rem",
                                }}>
                                  {niche}
                                </p>
                              )}
                              <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                                {sites.map(site => {
                                  const isActive = site.slug === activeSite;
                                  const isBuilding = buildSlugs.includes(site.slug) && !buildDone[site.slug];
                                  const badgeStyle = nicheBadgeStyle[site.niche] || nicheBadgeStyle.other;
                                  return (
                                    <div
                                      key={site.slug}
                                      onClick={() => {
                                        setActiveSite(site.slug);
                                        setWorkspaceView("single");
                                      }}
                                      style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "0.25rem",
                                        padding: "0.625rem 0.75rem",
                                        borderRadius: "8px",
                                        border: `1px solid ${isActive ? "rgba(245,245,245,0.35)" : "rgba(245,245,245,0.1)"}`,
                                        background: isActive ? "rgba(245,245,245,0.12)" : "rgba(245,245,245,0.05)",
                                        cursor: "pointer",
                                        transition: "all 0.15s",
                                      }}
                                    >
                                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", justifyContent: "space-between" }}>
                                        <p style={{
                                          fontSize: "0.9375rem",
                                          fontWeight: isActive ? 500 : 400,
                                          color: isActive ? "var(--fg)" : "var(--fg-muted)",
                                          margin: 0,
                                          overflow: "hidden",
                                          textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                          flex: 1,
                                          minWidth: 0,
                                        }}>
                                          {site.name}
                                        </p>
                                        {site.hasHtml && (
                                          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#4ade80", flexShrink: 0 }} />
                                        )}
                                      </div>
                                      <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                                        <span style={{
                                          fontFamily: "monospace",
                                          fontSize: "0.8125rem",
                                          color: "var(--fg-subtle)",
                                          overflow: "hidden",
                                          textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                          flex: 1,
                                          minWidth: 0,
                                        }}>
                                          {site.slug}
                                        </span>
                                        {isBuilding ? (
                                          <motion.span
                                            animate={{ opacity: [0.3, 1, 0.3] }}
                                            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                                            style={{
                                              fontSize: "0.75rem",
                                              padding: "0.125rem 0.375rem",
                                              borderRadius: "4px",
                                              background: "rgba(167,139,250,0.12)",
                                              color: "#a78bfa",
                                              flexShrink: 0,
                                            }}
                                          >
                                            building
                                          </motion.span>
                                        ) : (
                                          <span style={{
                                            fontSize: "0.75rem",
                                            padding: "0.125rem 0.375rem",
                                            borderRadius: "4px",
                                            flexShrink: 0,
                                            ...badgeStyle,
                                          }}>
                                            {site.niche || "other"}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </>
              ) : (
                <>
                  {/* Single view header */}
                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "0 0.75rem",
                    height: "48px",
                    borderBottom: "1px solid rgba(245,245,245,0.07)",
                    flexShrink: 0,
                  }}>
                    <button
                      onClick={() => setWorkspaceView("list")}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "28px",
                        height: "28px",
                        background: "transparent",
                        border: "none",
                        color: "var(--fg-muted)",
                        cursor: "pointer",
                        borderRadius: "5px",
                        flexShrink: 0,
                        padding: 0,
                      }}
                      title="Back to sites"
                    >
                      <ArrowLeft size={14} />
                    </button>
                    <span style={{
                      fontSize: "0.9375rem",
                      color: "var(--fg)",
                      fontWeight: 500,
                      flex: 1,
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}>
                      {builtSites.find(s => s.slug === activeSite)?.name || activeSite}
                    </span>
                    {/* Device toggle in header */}
                    <div style={{
                      display: "flex",
                      background: "rgba(245,245,245,0.04)",
                      border: "1px solid var(--border)",
                      borderRadius: "5px",
                      overflow: "hidden",
                      flexShrink: 0,
                    }}>
                      {(["desktop", "mobile"] as const).map(d => (
                        <button
                          key={d}
                          onClick={() => setWorkspaceDevice(d)}
                          title={d.charAt(0).toUpperCase() + d.slice(1)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "28px",
                            height: "26px",
                            background: workspaceDevice === d ? "rgba(245,245,245,0.1)" : "transparent",
                            border: "none",
                            color: workspaceDevice === d ? "var(--fg)" : "var(--fg-subtle)",
                            cursor: "pointer",
                            transition: "all 0.15s",
                          }}
                        >
                          {d === "desktop" ? <Monitor size={12} /> : <Smartphone size={12} />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Chat messages */}
                  <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "1rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {chatMessages.length === 0 && (
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: "0.5rem" }}>
                        <p style={{ fontSize: "0.875rem", color: "var(--fg-subtle)", textAlign: "center", margin: 0, lineHeight: 1.6 }}>
                          Describe a change to make to the site. Changes are applied live.
                        </p>
                      </div>
                    )}
                    {chatMessages.map((msg, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: msg.role === "user" ? "flex-end" : "flex-start",
                        }}
                      >
                        {msg.role === "user" ? (
                          <div style={{
                            maxWidth: "80%",
                            padding: "0.5rem 0.75rem",
                            borderRadius: "12px 12px 2px 12px",
                            background: "rgba(245,245,245,0.08)",
                            fontSize: "0.9375rem",
                            color: "var(--fg)",
                            lineHeight: 1.5,
                          }}>
                            {msg.text}
                          </div>
                        ) : (
                          <p style={{
                            maxWidth: "80%",
                            margin: 0,
                            fontSize: "0.9375rem",
                            color: "rgba(245,245,245,0.55)",
                            lineHeight: 1.5,
                            fontStyle: "italic",
                          }}>
                            {msg.text}
                          </p>
                        )}
                      </div>
                    ))}
                    {iterating && (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <motion.div
                          animate={{ opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                          style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--fg-muted)", flexShrink: 0 }}
                        />
                        <span style={{ fontSize: "0.875rem", color: "var(--fg-subtle)" }}>Updating site...</span>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Bottom bar */}
                  <div style={{
                    borderTop: "1px solid rgba(245,245,245,0.07)",
                    padding: "0.75rem",
                    flexShrink: 0,
                  }}>
                    {/* Plan/Execute toggle */}
                    <div style={{ display: "flex", alignItems: "center", gap: "0.25rem", marginBottom: "0.5rem" }}>
                      {(["plan", "execute"] as const).map(mode => (
                        <button
                          key={mode}
                          onClick={() => setChatMode(mode)}
                          style={{
                            fontSize: "0.9375rem",
                            padding: "0.3rem 0.75rem",
                            borderRadius: "5px",
                            border: chatMode === mode ? "1px solid rgba(245,245,245,0.25)" : "1px solid rgba(245,245,245,0.15)",
                            background: chatMode === mode ? "rgba(245,245,245,0.1)" : "transparent",
                            color: chatMode === mode ? "var(--fg)" : "rgba(245,245,245,0.75)",
                            cursor: "pointer",
                            fontFamily: "inherit",
                            textTransform: "capitalize",
                            transition: "all 0.15s",
                          }}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>

                    {/* Attachment chips */}
                    {(pickedElements.length > 0 || attachments.length > 0) && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem", marginBottom: "0.5rem" }}>
                        {pickedElements.map((el, i) => (
                          <div key={i} style={{
                            display: "flex", alignItems: "center", gap: "0.25rem",
                            padding: "0.2rem 0.5rem", borderRadius: "5px",
                            background: "rgba(167,139,250,0.15)", border: "1px solid rgba(167,139,250,0.3)",
                            fontSize: "0.75rem", color: "#a78bfa",
                          }}>
                            <Crosshair size={10} />
                            <span style={{ maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{el}</span>
                            <button onClick={() => setPickedElements(prev => prev.filter((_, j) => j !== i))}
                              style={{ background: "none", border: "none", color: "#a78bfa", cursor: "pointer", padding: 0, lineHeight: 1 }}>✕</button>
                          </div>
                        ))}
                        {attachments.map((att, i) => (
                          <div key={i} style={{
                            display: "flex", alignItems: "center", gap: "0.25rem",
                            padding: "0.2rem 0.5rem", borderRadius: "5px",
                            background: "rgba(245,245,245,0.08)", border: "1px solid rgba(245,245,245,0.12)",
                            fontSize: "0.75rem", color: "var(--fg-muted)",
                          }}>
                            {att.type.startsWith("image/") ? (
                              <img src={att.content} alt={att.name} style={{ width: 16, height: 16, objectFit: "cover", borderRadius: "2px" }} />
                            ) : (
                              <FileText size={10} />
                            )}
                            <span style={{ maxWidth: "120px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{att.name}</span>
                            <button onClick={() => setAttachments(prev => prev.filter((_, j) => j !== i))}
                              style={{ background: "none", border: "none", color: "var(--fg-muted)", cursor: "pointer", padding: 0, lineHeight: 1 }}>✕</button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Textarea + buttons */}
                    <div style={{
                      display: "flex",
                      gap: "0.5rem",
                      alignItems: "flex-end",
                      background: "rgba(245,245,245,0.03)",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                      padding: "0.5rem 0.625rem",
                    }}>
                      <textarea
                        ref={chatInputRef}
                        value={chatInput}
                        onChange={e => setChatInput(e.target.value)}
                        onKeyDown={handleChatKeyDown}
                        placeholder={activeSite ? `Change ${activeSite}...` : "Select a site first"}
                        disabled={!activeSite || iterating}
                        rows={1}
                        style={{
                          flex: 1,
                          background: "transparent",
                          border: "none",
                          outline: "none",
                          color: "var(--fg)",
                          fontSize: "0.9375rem",
                          fontFamily: "inherit",
                          resize: "none",
                          lineHeight: 1.5,
                          maxHeight: "120px",
                          overflowY: "auto",
                        }}
                      />
                      {/* Attach file button */}
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        title="Attach file"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: "28px",
                          height: "28px",
                          borderRadius: "5px",
                          background: "rgba(245,245,245,0.04)",
                          border: "1px solid transparent",
                          color: "var(--fg-subtle)",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                      ><Plus size={12} /></button>
                      {/* Element picker button */}
                      <button
                        onClick={() => setPicking(p => !p)}
                        title="Pick element"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: "28px",
                          height: "28px",
                          borderRadius: "5px",
                          background: picking ? "rgba(167,139,250,0.18)" : "rgba(245,245,245,0.04)",
                          border: picking ? "1px solid rgba(167,139,250,0.4)" : "1px solid transparent",
                          color: picking ? "#a78bfa" : "var(--fg-subtle)",
                          cursor: "pointer",
                          flexShrink: 0,
                          transition: "all 0.15s",
                        }}
                      >
                        <Crosshair size={12} />
                      </button>
                      {/* Send button */}
                      <button
                        onClick={handleSendChat}
                        disabled={!chatInput.trim() || !activeSite || iterating}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: "28px",
                          height: "28px",
                          borderRadius: "5px",
                          background: chatInput.trim() && activeSite && !iterating ? "var(--fg)" : "rgba(245,245,245,0.06)",
                          border: "none",
                          color: chatInput.trim() && activeSite && !iterating ? "var(--bg)" : "var(--fg-subtle)",
                          cursor: chatInput.trim() && activeSite && !iterating ? "pointer" : "not-allowed",
                          flexShrink: 0,
                          transition: "all 0.15s",
                        }}
                      >
                        <Send size={12} />
                      </button>
                    </div>
                    <p style={{ fontSize: "0.5875rem", color: "var(--fg-subtle)", margin: "0.375rem 0 0", textAlign: "center" }}>
                      Enter to send · Shift+Enter for newline
                    </p>
                  </div>
                </>
              )}
            </motion.div>

            {/* Right preview panel */}
            <div
              style={{
                flex: 1,
                minWidth: 0,
                height: "100svh",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                position: "relative",
                zIndex: 2,
              }}
            >
              {/* Browser bar */}
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.625rem 1rem",
                borderBottom: "1px solid var(--border)",
                flexShrink: 0,
                background: "rgba(245,245,245,0.01)",
              }}>
                {/* Traffic lights */}
                <div style={{ display: "flex", gap: "5px", flexShrink: 0 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "rgba(245,245,245,0.1)" }} />
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "rgba(245,245,245,0.1)" }} />
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "rgba(245,245,245,0.1)" }} />
                </div>

                {/* URL bar */}
                <div style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  background: "rgba(245,245,245,0.04)",
                  border: "1px solid var(--border)",
                  borderRadius: "6px",
                  padding: "0.25rem 0.625rem",
                  gap: "0.5rem",
                }}>
                  <span style={{
                    fontSize: "0.75rem",
                    color: "var(--fg-muted)",
                    fontFamily: "var(--font-geist-mono, monospace)",
                    flex: 1,
                  }}>
                    {activeSite ? `${activeSite}.nule.io` : "—"}
                  </span>
                  <button
                    onClick={() => setReloadKey(k => k + 1)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      background: "transparent",
                      border: "none",
                      color: "var(--fg-subtle)",
                      cursor: "pointer",
                      padding: "0",
                      flexShrink: 0,
                    }}
                    title="Reload"
                  >
                    <RefreshCw size={11} />
                  </button>
                </div>
              </div>

              {/* Picker overlay instruction bar */}
              {picking && (
                <div style={{
                  position: "absolute",
                  top: "48px",
                  left: "320px",
                  right: 0,
                  zIndex: 10,
                  background: "rgba(167,139,250,0.15)",
                  backdropFilter: "blur(4px)",
                  borderBottom: "1px solid rgba(167,139,250,0.3)",
                  padding: "0.5rem 1rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}>
                  <Crosshair size={12} color="#a78bfa" />
                  <span style={{ fontSize: "0.75rem", color: "#a78bfa" }}>Click any element to select it</span>
                  <button
                    onClick={() => setPicking(false)}
                    style={{ marginLeft: "auto", background: "transparent", border: "none", color: "rgba(167,139,250,0.7)", cursor: "pointer", padding: 0 }}
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              {/* iframe container */}
              <div style={{
                flex: 1,
                minHeight: 0,
                display: "flex",
                alignItems: workspaceDevice === "mobile" ? "center" : "stretch",
                justifyContent: workspaceDevice === "mobile" ? "center" : "stretch",
                padding: workspaceDevice === "mobile" ? "1.5rem" : "0",
                background: workspaceDevice === "mobile" ? "rgba(0,0,0,0.3)" : "transparent",
                overflow: "hidden",
              }}>
                {activeSite ? (
                  workspaceDevice === "mobile" ? (
                    <div style={{
                      width: "min(390px, calc((100vh - 6rem) * 390 / 844))",
                      aspectRatio: "390 / 844",
                      borderRadius: "40px",
                      overflow: "hidden",
                      border: "8px solid rgba(245,245,245,0.1)",
                      boxShadow: "0 0 0 1px rgba(245,245,245,0.04), 0 32px 80px rgba(0,0,0,0.6)",
                      position: "relative",
                      flexShrink: 0,
                    }}>
                      <iframe
                        ref={workspaceIframeRef}
                        key={`${activeSite}-${reloadKey}`}
                        src={`/api/preview/${activeSite}?v=${reloadKey}`}
                        title={`Preview: ${activeSite}`}
                        style={{ width: "100%", height: "100%", border: "none", display: "block", background: "#fff" }}
                        onLoad={(e) => {
                          try {
                            const doc = (e.target as HTMLIFrameElement).contentDocument;
                            if (doc && !doc.getElementById("__nule_no_scroll__")) {
                              const s = doc.createElement("style");
                              s.id = "__nule_no_scroll__";
                              s.textContent = "*::-webkit-scrollbar{display:none!important}html,body{scrollbar-width:none!important;-ms-overflow-style:none!important;overflow-x:hidden;}";
                              doc.head.appendChild(s);
                            }
                          } catch {}
                        }}
                      />
                    </div>
                  ) : (
                    <div ref={previewContainerRef} style={{ width: "100%", height: "100%", overflow: "hidden", position: "relative" }}>
                      <iframe
                        ref={workspaceIframeRef}
                        key={`${activeSite}-${reloadKey}`}
                        src={`/api/preview/${activeSite}?v=${reloadKey}`}
                        title={`Preview: ${activeSite}`}
                        style={{
                          position: "absolute",
                          top: 0,
                          left: "50%",
                          width: "1440px",
                          height: `${Math.ceil(100 / previewScale)}%`,
                          border: "none",
                          display: "block",
                          transformOrigin: "top center",
                          transform: `translateX(-50%) scale(${previewScale})`,
                        }}
                      />
                    </div>
                  )
                ) : (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                    <p style={{ fontSize: "0.875rem", color: "var(--fg-subtle)" }}>Select a site from the sidebar</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── DEAD CODE REMOVED ── placeholder so Preview overlay below still renders */}
      {false && (
        <div style={{ display: "none" }}>
          <AnimatePresence mode="wait">

            {/* STEP: LAUNCH */}
            {step === "launch" && (
              <motion.div key="launch" {...stepTransition} style={{ textAlign: "center" }}>
                <p style={{ fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--fg-muted)", marginBottom: "1.25rem" }}>
                  <TextScramble text="Nule Pipeline" />
                </p>

                <h1 style={{
                  fontSize: "clamp(2.5rem, 7vw, 4.5rem)",
                  fontWeight: 300,
                  letterSpacing: "-0.04em",
                  lineHeight: 1.05,
                  margin: "0 0 2.5rem",
                  color: "var(--fg)",
                }}>
                  Find. Build.<br />Ship.
                </h1>

                {/* Niche selector */}
                <div style={{ marginBottom: "2rem" }}>
                  <p style={{ fontSize: "0.75rem", color: "var(--fg-muted)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.75rem" }}>
                    Niche
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center" }}>
                    {NICHES.map(n => (
                      <NichePill key={n} niche={n} selected={niche === n} onClick={() => setNiche(n)} />
                    ))}
                  </div>
                </div>

                {/* Config selectors */}
                <div style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: "3rem",
                  marginBottom: "2.5rem",
                }}>
                  <PillSelector
                    label="Versions"
                    icon={<Layers size={14} />}
                    options={[1, 2, 3]}
                    value={versions}
                    onChange={setVersions}
                  />
                  <PillSelector
                    label="Parallel"
                    icon={<Zap size={14} />}
                    options={[1, 2, 3, 4, 5]}
                    value={parallel}
                    onChange={setParallel}
                  />
                </div>

                <motion.button
                  onClick={handleSearch}
                  whileTap={{ scale: 0.97 }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.625rem",
                    padding: "1rem 2.75rem",
                    background: "var(--fg)",
                    color: "var(--bg)",
                    fontSize: "0.9375rem",
                    fontWeight: 500,
                    letterSpacing: "-0.01em",
                    border: "none",
                    cursor: "pointer",
                    fontFamily: "inherit",
                    borderRadius: "10px",
                  }}
                >
                  <Search size={15} />
                  Start Pipeline
                </motion.button>

                <p style={{ fontSize: "0.6875rem", color: "var(--fg-subtle)", marginTop: "1.5rem", letterSpacing: "0.02em" }}>
                  {versions} version{versions > 1 ? "s" : ""} per site · {parallel} in parallel
                </p>
              </motion.div>
            )}

            {/* STEP: SEARCHING */}
            {step === "searching" && (
              <motion.div key="searching" {...stepTransition}>
                <p style={{ fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--fg-muted)", marginBottom: "2rem", textAlign: "center" }}>
                  <TextScramble text={`Searching ${niche} businesses`} />
                </p>

                {searchError && (
                  <div style={{ textAlign: "center", marginBottom: "1rem" }}>
                    <p style={{ color: "#f87171", fontSize: "0.875rem" }}>{searchError}</p>
                    <button
                      onClick={() => setStep("launch")}
                      style={{
                        marginTop: "0.75rem",
                        padding: "0.5rem 1rem",
                        background: "transparent",
                        border: "1px solid var(--border)",
                        color: "var(--fg-muted)",
                        fontSize: "0.75rem",
                        cursor: "pointer",
                        borderRadius: "6px",
                        fontFamily: "inherit",
                      }}
                    >
                      Try again
                    </button>
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {visibleBiz.map(biz => (
                    <BusinessCard key={biz.id} biz={biz} selected={false} onToggle={() => {}} onPreview={() => handlePreview(biz)} />
                  ))}
                </div>

                {searching && visibleBiz.length === 0 && (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                      <Loader2 size={20} style={{ color: "var(--fg-muted)" }} />
                    </motion.div>
                    <p style={{ fontSize: "0.8125rem", color: "var(--fg-muted)" }}>
                      Finding {niche} businesses...
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {/* STEP: QUEUE */}
            {step === "queue" && (
              <motion.div key="queue" {...stepTransition}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                  <div>
                    <h2 style={{ fontSize: "1.125rem", fontWeight: 500, letterSpacing: "-0.02em", margin: 0 }}>
                      {businesses.length} business{businesses.length !== 1 ? "es" : ""} found
                    </h2>
                    <p style={{ fontSize: "0.8125rem", color: "var(--fg-muted)", margin: "0.25rem 0 0" }}>
                      {niche} · {versions} version{versions > 1 ? "s" : ""} · {parallel} parallel
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                      onClick={() => { setStep("launch"); setBusinesses([]); setVisibleBiz([]); setSelected(new Set()); }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        padding: "0.5rem 0.875rem",
                        background: "transparent",
                        border: "1px solid var(--border)",
                        color: "var(--fg-muted)",
                        fontSize: "0.75rem",
                        cursor: "pointer",
                        borderRadius: "6px",
                        fontFamily: "inherit",
                      }}
                    >
                      <X size={12} style={{ marginRight: "0.375rem" }} /> Reset
                    </button>
                    <button
                      onClick={handleLaunch}
                      disabled={selectedCount === 0 || launching}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.375rem",
                        padding: "0.5rem 1.25rem",
                        background: selectedCount > 0 ? "var(--fg)" : "rgba(245,245,245,0.1)",
                        color: selectedCount > 0 ? "var(--bg)" : "var(--fg-subtle)",
                        fontSize: "0.8125rem",
                        fontWeight: 500,
                        border: "none",
                        cursor: selectedCount > 0 && !launching ? "pointer" : "not-allowed",
                        borderRadius: "6px",
                        fontFamily: "inherit",
                        transition: "all 0.2s",
                      }}
                    >
                      <Play size={12} />
                      {launching ? "Launching..." : `Build ${selectedCount} site${selectedCount !== 1 ? "s" : ""}${versions > 1 ? ` x ${versions}v` : ""}`}
                    </button>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem", maxHeight: "60vh", overflowY: "auto" }}>
                  {businesses.map(biz => (
                    <BusinessCard
                      key={biz.id}
                      biz={biz}
                      selected={selected.has(biz.id)}
                      onToggle={() => toggleBiz(biz.id)}
                      onPreview={() => handlePreview(biz)}
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {/* STEP: BUILDING */}
            {step === "building" && (
              <motion.div key="building" {...stepTransition}>
                {buildSlugs.map(slug => {
                  const log = buildLogs[slug] || "";
                  const done = buildDone[slug] || false;

                  const PHASES = [
                    { id: "intake",   label: "Intake",   pattern: /phase 1|intake|brief/i },
                    { id: "research", label: "Research", pattern: /phase 2|research|review|social/i },
                    { id: "build",    label: "Build",    pattern: /phase 3|structure\.html|styles\.css|content\.json/i },
                    { id: "assembly", label: "Assembly", pattern: /phase 4|assembl|merge/i },
                    { id: "qa",       label: "QA",       pattern: /phase 5|qa|audit|score/i },
                  ];

                  let activePhase = -1;
                  for (let p = PHASES.length - 1; p >= 0; p--) {
                    if (PHASES[p].pattern.test(log)) { activePhase = p; break; }
                  }
                  if (log && activePhase === -1) activePhase = 0;

                  const revealPhase = revealPhases[slug] ?? (done ? 5 : -1);
                  const visuallyDone = revealPhase >= 5;
                  const displayPhase = visuallyDone ? activePhase : (revealPhase >= 0 ? revealPhase : activePhase);

                  const progress = visuallyDone ? 100 : displayPhase < 0 ? 0
                    : Math.round(((displayPhase + 0.5) / PHASES.length) * 100);

                  const viewUrl = buildDeployUrls[slug] || `/api/preview/${slug}`;

                  return (
                    <div key={slug} style={{ marginBottom: "2.5rem" }}>

                      {/* Header: slug + pulse + stop */}
                      <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "1.75rem" }}>
                        {visuallyDone ? (
                          <Check size={13} style={{ color: "#4ade80" }} />
                        ) : (
                          <motion.div
                            animate={{ opacity: [0.25, 1, 0.25] }}
                            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                            style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--fg)", flexShrink: 0 }}
                          />
                        )}
                        <span style={{ fontSize: "1rem", fontWeight: 500, letterSpacing: "-0.025em" }}>{slug}</span>
                        {visuallyDone && (
                          <span style={{ fontSize: "0.5875rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "#4ade80" }}>
                            Complete
                          </span>
                        )}
                        {!visuallyDone && (
                          <button
                            onClick={async () => { await fetch(`/api/build?slug=${slug}`, { method: "DELETE" }); }}
                            style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.25rem", padding: "0.25rem 0.625rem", background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.18)", color: "#f87171", fontSize: "0.625rem", cursor: "pointer", borderRadius: "5px", fontFamily: "inherit" }}
                          >
                            <X size={9} /> Stop
                          </button>
                        )}
                      </div>

                      {/* Phase track */}
                      <div style={{ display: "flex", alignItems: "flex-start", marginBottom: "0.875rem" }}>
                        {PHASES.map((phase, idx) => {
                          let status: "done" | "active" | "pending" = "pending";
                          if (visuallyDone || idx < revealPhase) status = "done";
                          else if (idx === revealPhase) status = "active";
                          const isLast = idx === PHASES.length - 1;
                          return (
                            <React.Fragment key={phase.id}>
                              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem", flexShrink: 0 }}>
                                <div style={{
                                  width: 26, height: 26, borderRadius: "50%",
                                  background: status === "done" ? "#4ade80" : "transparent",
                                  border: `1.5px solid ${status === "done" ? "#4ade80" : status === "active" ? "rgba(245,245,245,0.6)" : "rgba(245,245,245,0.1)"}`,
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                  transition: "all 0.45s ease",
                                }}>
                                  {status === "done" && <Check size={11} style={{ color: "#000" }} />}
                                  {status === "active" && (
                                    <motion.div
                                      animate={{ scale: [0.7, 1, 0.7], opacity: [0.4, 1, 0.4] }}
                                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                                      style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--fg)" }}
                                    />
                                  )}
                                  {status === "pending" && (
                                    <span style={{ fontSize: "0.5625rem", color: "rgba(245,245,245,0.18)", fontFamily: "monospace" }}>
                                      {String(idx + 1).padStart(2, "0")}
                                    </span>
                                  )}
                                </div>
                                <span style={{
                                  fontSize: "0.5875rem",
                                  letterSpacing: "0.06em",
                                  textTransform: "uppercase",
                                  color: status === "done" ? "#4ade80" : status === "active" ? "var(--fg)" : "rgba(245,245,245,0.18)",
                                  fontWeight: status === "active" ? 600 : 400,
                                  transition: "all 0.45s ease",
                                  whiteSpace: "nowrap",
                                }}>
                                  {phase.label}
                                </span>
                              </div>
                              {!isLast && (
                                <div style={{
                                  flex: 1,
                                  height: 1,
                                  marginTop: 13,
                                  background: visuallyDone || idx < revealPhase
                                    ? "linear-gradient(90deg, #4ade80, rgba(74,222,128,0.3))"
                                    : "rgba(245,245,245,0.07)",
                                  transition: "background 0.5s ease",
                                }} />
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>

                      {/* Progress bar */}
                      <div style={{ height: 2, background: "rgba(245,245,245,0.05)", borderRadius: 1, overflow: "hidden", marginBottom: "1.5rem" }}>
                        <motion.div
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                          style={{ height: "100%", background: visuallyDone ? "#4ade80" : "rgba(245,245,245,0.5)", borderRadius: 1 }}
                        />
                      </div>

                      {/* Current phase label */}
                      {!visuallyDone && displayPhase >= 0 && (
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={displayPhase}
                            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                            exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
                            transition={{ duration: 0.3 }}
                            style={{ marginBottom: "1.5rem" }}
                          >
                            <p style={{ fontSize: "0.625rem", color: "var(--fg-subtle)", letterSpacing: "0.1em", textTransform: "uppercase", margin: "0 0 0.3rem" }}>
                              Step {displayPhase + 1} of {PHASES.length}
                            </p>
                            <h3 style={{ fontSize: "clamp(1.75rem, 5vw, 2.5rem)", fontWeight: 300, letterSpacing: "-0.04em", margin: 0, lineHeight: 1.1, color: "var(--fg)" }}>
                              {PHASES[displayPhase].label}
                            </h3>
                          </motion.div>
                        </AnimatePresence>
                      )}

                      {/* Done state — two buttons */}
                      {visuallyDone && (
                        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: "1.5rem" }}>
                          <h3 style={{ fontSize: "clamp(1.75rem, 5vw, 2.5rem)", fontWeight: 300, letterSpacing: "-0.04em", margin: "0 0 0.25rem", color: "#4ade80" }}>
                            Site Ready
                          </h3>
                          {buildDeployUrls[slug] && (
                            <p style={{ fontSize: "0.6875rem", color: "var(--fg-muted)", margin: "0 0 1rem", fontFamily: "monospace" }}>
                              {buildDeployUrls[slug]}
                            </p>
                          )}
                          <div style={{ display: "flex", gap: "0.625rem", alignItems: "center" }}>
                            <button
                              onClick={() => enterWorkspace(slug)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.5rem",
                                padding: "0.625rem 1.25rem",
                                background: "var(--fg)",
                                color: "var(--bg)",
                                fontSize: "0.8125rem",
                                fontWeight: 500,
                                borderRadius: "8px",
                                border: "none",
                                cursor: "pointer",
                                fontFamily: "inherit",
                                letterSpacing: "-0.01em",
                              }}
                            >
                              <Monitor size={13} /> Open Workspace
                            </button>
                            <a
                              href={viewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.5rem",
                                padding: "0.625rem 1.25rem",
                                background: "transparent",
                                color: "var(--fg-muted)",
                                fontSize: "0.8125rem",
                                fontWeight: 400,
                                borderRadius: "8px",
                                border: "1px solid var(--border)",
                                textDecoration: "none",
                                letterSpacing: "-0.01em",
                              }}
                            >
                              <ExternalLink size={13} /> View Live
                            </a>
                          </div>
                        </motion.div>
                      )}

                      {/* Activity stream */}
                      {log.trim().length > 0 && (() => {
                        // Extract clean signal lines from raw claude output
                        type Event = { icon: string; color: string; text: string; key: string };
                        const events: Event[] = [];
                        const seen = new Set<string>();

                        const SIGNAL_RULES: Array<{ pattern: RegExp; icon: string; color: string; extract?: (m: RegExpMatchArray) => string }> = [
                          { pattern: /BUILD STARTED.*?---/i,             icon: "▶", color: "#a78bfa", extract: () => "Build started" },
                          { pattern: /phase [12345][:— ]/i,              icon: "#", color: "rgba(245,245,245,0.8)" },
                          { pattern: /spawning?\s+([\w-]+)\s+agent/i,    icon: "⟳", color: "#a78bfa", extract: m => `Spawning ${m[1]} agent` },
                          { pattern: /reading\s+(?:build-brief|brief)/i, icon: "📋", color: "#a78bfa", extract: () => "Reading build brief" },
                          { pattern: /searching.{0,40}(?:google|review|yelp|birdeye)/i, icon: "🔍", color: "#a78bfa" },
                          { pattern: /fetching.{0,60}/i,                 icon: "↓", color: "#a78bfa" },
                          { pattern: /scraped?.{0,50}photo/i,            icon: "📷", color: "#a78bfa" },
                          { pattern: /downloaded?.{0,50}/i,              icon: "↓", color: "#a78bfa" },
                          { pattern: /found\s+(\d+)\s+review/i,          icon: "★", color: "#fbbf24", extract: m => `Found ${m[1]} reviews` },
                          { pattern: /found\s+(\d+)\s+photo/i,           icon: "📷", color: "#a78bfa", extract: m => `Found ${m[1]} photos` },
                          { pattern: /writing\s+(?:structure|html|skeleton)/i, icon: "✏", color: "#38bdf8", extract: () => "Writing HTML structure" },
                          { pattern: /writing\s+(?:css|styles?|design)/i,      icon: "✏", color: "#38bdf8", extract: () => "Writing CSS design system" },
                          { pattern: /writing\s+(?:copy|content|json)/i,       icon: "✏", color: "#38bdf8", extract: () => "Writing copy & content" },
                          { pattern: /assembl/i,                          icon: "🔧", color: "#38bdf8", extract: () => "Assembling index.html" },
                          { pattern: /pre.?ship.{0,20}check/i,           icon: "✓", color: "#4ade80", extract: () => "Running pre-ship checklist" },
                          { pattern: /auditor|qa\s+pass|audit/i,         icon: "★", color: "#38bdf8" },
                          { pattern: /score[:\s]+(\d+\.?\d*)\/10/i,      icon: "★", color: "#fbbf24", extract: m => `Score: ${m[1]}/10` },
                          { pattern: /weighted\s+average[:\s]+([\d.]+)/i, icon: "★", color: "#4ade80", extract: m => `Weighted avg: ${m[1]}` },
                          { pattern: /saved?\s+(?:to\s+)?[\w/.-]+\.(?:json|html|css|md)/i, icon: "✓", color: "#4ade80" },
                          { pattern: /wrote\s+[\w/.-]+/i,                icon: "✓", color: "#4ade80" },
                          { pattern: /deploying?|pushing?\s+to\s+(?:github|vercel)/i, icon: "🚀", color: "#a78bfa" },
                          { pattern: /deployed?.+vercel\.app/i,          icon: "🚀", color: "#4ade80" },
                          { pattern: /BUILD COMPLETE/i,                  icon: "✓", color: "#4ade80", extract: () => "Build complete" },
                          { pattern: /BUILD FAILED/i,                    icon: "✗", color: "#f87171", extract: () => "Build failed" },
                          { pattern: /error[:!]/i,                       icon: "✗", color: "#f87171" },
                        ];

                        for (const raw of log.split("\n")) {
                          const line = raw.trim().replace(/\s+/g, " ");
                          if (!line || line.length < 6) continue;
                          for (const rule of SIGNAL_RULES) {
                            const m = line.match(rule.pattern);
                            if (m) {
                              const text = rule.extract ? rule.extract(m) : line.replace(/^[\s>*\-•#]+/, "").slice(0, 80);
                              const key = text.toLowerCase().slice(0, 40);
                              if (!seen.has(key)) {
                                seen.add(key);
                                events.push({ icon: rule.icon, color: rule.color, text, key: `${events.length}-${key}` });
                              }
                              break;
                            }
                          }
                        }

                        if (events.length === 0) return null;

                        return (
                          <div style={{ borderRadius: "10px", border: "1px solid var(--border)", overflow: "hidden", background: "rgba(0,0,0,0.2)" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", padding: "0.4375rem 0.75rem", borderBottom: "1px solid rgba(245,245,245,0.04)", background: "rgba(245,245,245,0.015)" }}>
                              <Terminal size={9} style={{ color: "var(--fg-subtle)" }} />
                              <span style={{ fontSize: "0.5875rem", color: "var(--fg-subtle)", letterSpacing: "0.1em", textTransform: "uppercase" }}>Activity</span>
                            </div>
                            <div style={{ maxHeight: 220, overflowY: "auto" }}>
                              {events.map((ev) => (
                                <div key={ev.key} style={{ display: "flex", gap: "0.625rem", padding: "0.375rem 0.75rem", fontSize: "0.6875rem", lineHeight: 1.5, borderBottom: "1px solid rgba(245,245,245,0.025)", alignItems: "flex-start" }}>
                                  <span style={{ color: ev.color, flexShrink: 0, width: "14px", textAlign: "center", marginTop: "1px", fontSize: "0.625rem" }}>{ev.icon}</span>
                                  <span style={{ color: "rgba(245,245,245,0.55)", flex: 1, wordBreak: "break-word" }}>{ev.text}</span>
                                </div>
                              ))}
                              <div ref={logEndRef} />
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    onClick={() => { setStep("launch"); setBusinesses([]); setVisibleBiz([]); setSelected(new Set()); setBuildSlugs([]); }}
                    style={{ padding: "0.375rem 0.75rem", background: "transparent", border: "1px solid var(--border)", color: "var(--fg-muted)", fontSize: "0.75rem", cursor: "pointer", borderRadius: "6px", fontFamily: "inherit" }}
                  >
                    New batch
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      )}

      {/* Preview overlay (search results preview — untouched) */}
      <AnimatePresence>
        {previewBiz && (
          <PreviewOverlay
            business={previewBiz}
            previewHtml={previewHtml}
            loading={previewLoading}
            onClose={() => { setPreviewBiz(null); setPreviewHtml(""); }}
          />
        )}
      </AnimatePresence>

      {/* Hidden file input for attachments */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf,.txt,.md"
        multiple
        style={{ display: "none" }}
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          files.forEach(file => {
            const reader = new FileReader();
            reader.onload = (ev) => {
              setAttachments(prev => [...prev, {
                name: file.name,
                type: file.type,
                content: ev.target?.result as string,
              }]);
            };
            reader.readAsDataURL(file);
          });
          e.target.value = "";
        }}
      />
    </main>
  );
}
