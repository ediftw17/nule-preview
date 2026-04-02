"use client";

import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MeshGradient } from "@paper-design/shaders-react";
import { AnimatedGroup } from "@/components/ui/animated-group";
import { TextScramble } from "@/components/ui/text-scramble";
import UrlInput, { type SourceType } from "@/components/builder/UrlInput";
import SubdomainPicker from "@/components/builder/SubdomainPicker";
import ScrapingProgress, { type ScrapeStage, type BusinessCard } from "@/components/builder/ScrapingProgress";
import PreviewReveal from "@/components/builder/PreviewReveal";

type Step = "input" | "subdomain" | "scraping" | "preview";

const stepTransition = {
  initial: { opacity: 0, scale: 0.97, filter: "blur(6px)" },
  animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, scale: 0.97, filter: "blur(6px)" },
  transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
};

const heroVariants = {
  container: {
    hidden: {},
    visible: {
      transition: { staggerChildren: 0.15, delayChildren: 0.1 },
    },
  },
  item: {
    hidden: { opacity: 0, y: 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: "spring" as const, bounce: 0.3, duration: 1.5 },
    },
  },
};

// --- Mock scraping simulation (replace with real API calls later) ---

const MOCK_STAGES: ScrapeStage[] = [
  { label: "Reading your business page...", status: "waiting" },
  { label: "Pulling reviews...", status: "waiting" },
  { label: "Gathering photos...", status: "waiting" },
  { label: "Identifying services...", status: "waiting" },
  { label: "Writing your story...", status: "waiting" },
  { label: "Building your site...", status: "waiting" },
];

const MOCK_CARDS: BusinessCard[] = [
  {
    type: "identity",
    data: {
      name: "Tri County Air Solutions",
      category: "HVAC Contractor",
      rating: 4.8,
      reviewCount: 127,
    },
  },
  {
    type: "contact",
    data: {
      phone: "(405) 555-0172",
      address: "123 Main St, Shawnee, OK 74801",
      website: "tricountyok.com",
    },
  },
  {
    type: "hours",
    data: {
      hours: {
        monday: { open: "7:00 AM", close: "6:00 PM" },
        tuesday: { open: "7:00 AM", close: "6:00 PM" },
        wednesday: { open: "7:00 AM", close: "6:00 PM" },
        thursday: { open: "7:00 AM", close: "6:00 PM" },
        friday: { open: "7:00 AM", close: "6:00 PM" },
        saturday: { open: "8:00 AM", close: "2:00 PM" },
        sunday: null,
      },
    },
  },
  {
    type: "review",
    data: {
      rating: 5,
      text: "They showed up on time, explained everything clearly, and had our AC running perfectly within an hour. Best HVAC service in Shawnee.",
      author: "Mike R.",
    },
  },
  {
    type: "photos",
    data: {
      photos: [
        "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=300&h=300&fit=crop",
        "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=300&h=300&fit=crop",
        "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=300&h=300&fit=crop",
        "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=300&h=300&fit=crop",
        "https://images.unsplash.com/photo-1631545806609-e5b3ae225f4e?w=300&h=300&fit=crop",
        "https://images.unsplash.com/photo-1613685703305-70d41fb3e1e5?w=300&h=300&fit=crop",
      ],
    },
  },
  {
    type: "services",
    data: {
      services: [
        { name: "AC Repair & Installation", description: "Emergency and scheduled service" },
        { name: "Heating Systems", description: "Furnace repair, heat pump installation" },
        { name: "Duct Cleaning", description: "Full duct inspection and cleaning" },
        { name: "Maintenance Plans", description: "Seasonal tune-ups and priority service" },
      ],
    },
  },
];

const MOCK_PREVIEW_HTML = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:system-ui,-apple-system,sans-serif;color:#1a1a1a;background:#fff}
nav{display:flex;justify-content:space-between;align-items:center;padding:1rem 2rem;background:#1a4fa0;color:#fff}
nav h1{font-size:1.125rem;font-weight:600}
nav a{color:#fff;text-decoration:none;padding:0.5rem 1.25rem;background:rgba(255,255,255,0.2);border-radius:6px;font-size:0.875rem}
.hero{padding:4rem 2rem;text-align:center;background:linear-gradient(135deg,#1a4fa0,#2563eb);color:#fff}
.hero h2{font-size:2.5rem;font-weight:700;margin-bottom:1rem}
.hero p{font-size:1.125rem;opacity:0.9;max-width:600px;margin:0 auto 2rem}
.hero .cta{display:inline-block;padding:0.875rem 2rem;background:#f97316;color:#fff;text-decoration:none;border-radius:8px;font-weight:600}
.services{padding:4rem 2rem;max-width:900px;margin:0 auto}
.services h3{font-size:1.5rem;margin-bottom:2rem;text-align:center}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:1.5rem}
.card{padding:1.5rem;border:1px solid #e5e7eb;border-radius:12px}
.card h4{font-size:1rem;margin-bottom:0.5rem}
.card p{font-size:0.875rem;color:#6b7280}
.reviews{padding:3rem 2rem;background:#f9fafb;text-align:center}
.reviews h3{font-size:1.5rem;margin-bottom:0.5rem}
.stars{color:#eab308;font-size:1.25rem;margin-bottom:1rem}
.review-text{font-style:italic;max-width:500px;margin:0 auto 0.5rem;color:#374151}
.review-author{font-size:0.875rem;color:#9ca3af}
footer{padding:2rem;text-align:center;background:#1a1a1a;color:#9ca3af;font-size:0.8125rem}
footer a{color:#9ca3af}
</style></head><body>
<nav><h1>Tri County Air Solutions</h1><a href="tel:4055550172">Call (405) 555-0172</a></nav>
<div class="hero">
<h2>Your Comfort, Our Priority</h2>
<p>Full-service HVAC solutions for homes and businesses in Shawnee and the Tri-County area.</p>
<a class="cta" href="#">Get a Free Quote</a>
</div>
<div class="services">
<h3>Our Services</h3>
<div class="grid">
<div class="card"><h4>AC Repair & Installation</h4><p>Emergency and scheduled service for all makes and models.</p></div>
<div class="card"><h4>Heating Systems</h4><p>Furnace repair, heat pump installation, and winter prep.</p></div>
<div class="card"><h4>Duct Cleaning</h4><p>Full duct inspection and professional cleaning service.</p></div>
<div class="card"><h4>Maintenance Plans</h4><p>Seasonal tune-ups and priority service membership.</p></div>
</div>
</div>
<div class="reviews">
<h3>What Our Customers Say</h3>
<div class="stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
<p class="review-text">"They showed up on time, explained everything clearly, and had our AC running perfectly within an hour. Best HVAC service in Shawnee."</p>
<p class="review-author">- Mike R.</p>
</div>
<footer><p>&copy; 2026 Tri County Air Solutions &middot; A <a href="https://nule.io">Nule & Co.</a> website</p></footer>
</body></html>`;

function useMockScrape() {
  const [stages, setStages] = useState<ScrapeStage[]>(MOCK_STAGES);
  const [cards, setCards] = useState<BusinessCard[]>([]);
  const timerRefs = useRef<ReturnType<typeof setTimeout>[]>([]);

  const start = useCallback(() => {
    timerRefs.current.forEach(clearTimeout);
    timerRefs.current = [];

    const delays = [0, 2000, 4500, 7000, 10000, 13000];
    const completions = [1500, 4000, 6500, 9500, 12500, 15000];

    delays.forEach((delay, i) => {
      const t1 = setTimeout(() => {
        setStages((prev) =>
          prev.map((s, j) => (j === i ? { ...s, status: "active" } : s))
        );
      }, delay);
      timerRefs.current.push(t1);

      const t2 = setTimeout(() => {
        setStages((prev) =>
          prev.map((s, j) => (j === i ? { ...s, status: "complete" } : s))
        );
        if (MOCK_CARDS[i]) {
          setCards((prev) => [...prev, MOCK_CARDS[i]]);
        }
      }, completions[i]);
      timerRefs.current.push(t2);
    });

    return () => timerRefs.current.forEach(clearTimeout);
  }, []);

  return { stages, cards, start };
}

export default function BuilderPage() {
  const [step, setStep] = useState<Step>("input");
  const [url, setUrl] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("gbp");
  const [subdomain, setSubdomain] = useState("");
  const { stages, cards, start: startScrape } = useMockScrape();

  const handleUrlSubmit = useCallback((submittedUrl: string, type: SourceType) => {
    setUrl(submittedUrl);
    setSourceType(type);
    setStep("subdomain");
  }, []);

  const handleSubdomainClaim = useCallback((claimed: string) => {
    setSubdomain(claimed);
    setStep("scraping");
    startScrape();
  }, [startScrape]);

  const handleScrapeComplete = useCallback(() => {
    setStep("preview");
  }, []);

  return (
    <main style={{
      minHeight: "100svh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "0 2rem",
      position: "relative",
    }}>
      {/* Mesh gradient background — fixed, full viewport */}
      <div style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", opacity: 0.2, pointerEvents: "none", zIndex: 0 }}>
        <MeshGradient
          style={{ width: "100%", height: "100%" }}
          colors={["#000000", "#1a1a1a", "#333333", "#ffffff"]}
          speed={0.5}
        />
      </div>

      <div style={{ width: "100%", position: "relative", zIndex: 1 }}>
        <AnimatePresence mode="wait">
          {/* STEP 0: URL Input */}
          {step === "input" && (
            <motion.div key="input" {...stepTransition} style={{ textAlign: "center" }}>
              <AnimatedGroup variants={heroVariants}>
                <p style={{
                  fontSize: "0.7rem",
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "var(--fg-muted)",
                  margin: "0 0 1.25rem",
                }}>
                  <TextScramble text="Free Preview" />
                </p>

                <h1 style={{
                  fontSize: "clamp(2.5rem, 7vw, 5rem)",
                  fontWeight: 300,
                  letterSpacing: "-0.04em",
                  lineHeight: 1.05,
                  margin: "0 0 1.25rem",
                  color: "var(--fg)",
                }}>
                  See your new website<br />in 60 seconds
                </h1>

                <p style={{
                  maxWidth: "520px",
                  margin: "0 auto 2rem",
                  color: "var(--fg-muted)",
                  fontSize: "0.9375rem",
                  lineHeight: 1.6,
                }}>
                  Paste your Google Business listing and we'll build a live preview with your real data.
                </p>

                <UrlInput onSubmit={handleUrlSubmit} />

                <p style={{
                  fontSize: "0.6875rem",
                  color: "var(--fg-subtle)",
                  marginTop: "2rem",
                  letterSpacing: "0.02em",
                }}>
                  No payment required. No account needed.
                </p>
              </AnimatedGroup>
            </motion.div>
          )}

          {/* STEP 1: Subdomain Picker */}
          {step === "subdomain" && (
            <motion.div key="subdomain" {...stepTransition}>
              <motion.div
                initial={{ opacity: 1 }}
                animate={{ opacity: 0.5, scale: 0.95, y: -20 }}
                transition={{ duration: 0.5 }}
                style={{
                  textAlign: "center",
                  marginBottom: "3rem",
                  pointerEvents: "none",
                }}
              >
                <p style={{
                  fontSize: "0.75rem",
                  color: "var(--fg-subtle)",
                  letterSpacing: "0.04em",
                }}>
                  Building from: {url.length > 50 ? url.slice(0, 50) + "..." : url}
                </p>
              </motion.div>

              <SubdomainPicker
                suggestedName={
                  url.includes("place/")
                    ? url.split("place/")[1]?.split("/")[0]?.replace(/\+/g, "-").toLowerCase() || "my-business"
                    : "my-business"
                }
                onClaim={handleSubdomainClaim}
              />
            </motion.div>
          )}

          {/* STEP 2: Scraping Progress */}
          {step === "scraping" && (
            <motion.div key="scraping" {...stepTransition} style={{
              position: "fixed",
              inset: 0,
              zIndex: 10,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "2rem",
            }}>
              {/* Header — absolutely positioned at top center */}
              <div style={{
                position: "absolute",
                top: "clamp(3rem, 8vh, 6rem)",
                left: 0,
                right: 0,
                textAlign: "center",
              }}>
                <p style={{
                  fontSize: "0.7rem",
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "var(--fg-muted)",
                  marginBottom: "0.75rem",
                }}>
                  <TextScramble text="Building Your Site" />
                </p>
                <h2 style={{
                  fontSize: "clamp(1.25rem, 3vw, 1.75rem)",
                  fontWeight: 300,
                  letterSpacing: "-0.02em",
                  color: "var(--fg)",
                }}>
                  {subdomain}.nule.io
                </h2>
              </div>

              {/* Scraping content — centered */}
              <div style={{ width: "100%", maxWidth: "700px" }}>
                <ScrapingProgress
                  stages={stages}
                  cards={cards}
                  onComplete={handleScrapeComplete}
                />
              </div>
            </motion.div>
          )}

          {/* STEP 3: Preview Reveal — fixed viewport, no scroll */}
          {step === "preview" && (
            <motion.div key="preview" {...stepTransition} style={{
              position: "fixed",
              inset: 0,
              zIndex: 10,
              display: "flex",
              flexDirection: "column",
              padding: "1rem 2rem",
            }}>
              <PreviewReveal
                subdomain={subdomain}
                previewHtml={MOCK_PREVIEW_HTML}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
