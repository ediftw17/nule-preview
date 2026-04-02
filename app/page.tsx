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

// --- MOCK (kept for reference) ---
// const MOCK_STAGES: ScrapeStage[] = [
//   { label: "Reading your business page...", status: "waiting" },
//   { label: "Pulling reviews...", status: "waiting" },
//   { label: "Gathering photos...", status: "waiting" },
//   { label: "Identifying services...", status: "waiting" },
//   { label: "Writing your story...", status: "waiting" },
//   { label: "Building your site...", status: "waiting" },
// ];

// const MOCK_CARDS: BusinessCard[] = [
//   {
//     type: "identity",
//     data: {
//       name: "Tri County Air Solutions",
//       category: "HVAC Contractor",
//       rating: 4.8,
//       reviewCount: 127,
//     },
//   },
//   {
//     type: "contact",
//     data: {
//       phone: "(405) 555-0172",
//       address: "123 Main St, Shawnee, OK 74801",
//       website: "tricountyok.com",
//     },
//   },
//   {
//     type: "hours",
//     data: {
//       hours: {
//         monday: { open: "7:00 AM", close: "6:00 PM" },
//         tuesday: { open: "7:00 AM", close: "6:00 PM" },
//         wednesday: { open: "7:00 AM", close: "6:00 PM" },
//         thursday: { open: "7:00 AM", close: "6:00 PM" },
//         friday: { open: "7:00 AM", close: "6:00 PM" },
//         saturday: { open: "8:00 AM", close: "2:00 PM" },
//         sunday: null,
//       },
//     },
//   },
//   {
//     type: "review",
//     data: {
//       rating: 5,
//       text: "They showed up on time, explained everything clearly, and had our AC running perfectly within an hour. Best HVAC service in Shawnee.",
//       author: "Mike R.",
//     },
//   },
//   {
//     type: "photos",
//     data: {
//       photos: [
//         "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=300&h=300&fit=crop",
//         "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=300&h=300&fit=crop",
//         "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=300&h=300&fit=crop",
//         "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=300&h=300&fit=crop",
//         "https://images.unsplash.com/photo-1631545806609-e5b3ae225f4e?w=300&h=300&fit=crop",
//         "https://images.unsplash.com/photo-1613685703305-70d41fb3e1e5?w=300&h=300&fit=crop",
//       ],
//     },
//   },
//   {
//     type: "services",
//     data: {
//       services: [
//         { name: "AC Repair & Installation", description: "Emergency and scheduled service" },
//         { name: "Heating Systems", description: "Furnace repair, heat pump installation" },
//         { name: "Duct Cleaning", description: "Full duct inspection and cleaning" },
//         { name: "Maintenance Plans", description: "Seasonal tune-ups and priority service" },
//       ],
//     },
//   },
// ];

// const MOCK_PREVIEW_HTML = `...`;
// --- END MOCK ---

// --- DNA Hub type (matches API response) ---

interface DnaHub {
  name: string;
  category: string;
  tagline: string;
  phone: string;
  address: string;
  website: string;
  rating: number;
  reviewCount: number;
  hours: Record<string, { open: string; close: string } | null>;
  reviews: Array<{ rating: number; text: string; author: string }>;
  photos: string[];
  services: Array<{ name: string; description: string }>;
}

// --- Real pipeline stages ---

const INITIAL_STAGES: ScrapeStage[] = [
  { label: "Fetching website...", status: "waiting" },
  { label: "Extracting business data...", status: "waiting" },
  { label: "Pulling reviews & ratings...", status: "waiting" },
  { label: "Gathering photos...", status: "waiting" },
  { label: "Identifying services...", status: "waiting" },
  { label: "Finalizing your profile...", status: "waiting" },
];

// Build BusinessCard array from DnaHub data
function buildCards(hub: DnaHub): BusinessCard[] {
  const cards: BusinessCard[] = [];

  cards.push({
    type: "identity",
    data: {
      name: hub.name,
      category: hub.category,
      rating: hub.rating,
      reviewCount: hub.reviewCount,
    },
  });

  cards.push({
    type: "contact",
    data: {
      phone: hub.phone,
      address: hub.address,
      website: hub.website,
    },
  });

  cards.push({
    type: "hours",
    data: { hours: hub.hours },
  });

  if (hub.reviews.length > 0) {
    cards.push({
      type: "review",
      data: hub.reviews[0],
    });
  } else {
    // Placeholder review card so stage count matches
    cards.push({
      type: "review",
      data: { rating: 5, text: "Great business, highly recommended!", author: "Customer" },
    });
  }

  cards.push({
    type: "photos",
    data: { photos: hub.photos },
  });

  cards.push({
    type: "services",
    data: { services: hub.services },
  });

  return cards;
}

// --- Real pipeline hook ---

function useRealPipeline() {
  const [stages, setStages] = useState<ScrapeStage[]>(INITIAL_STAGES);
  const [cards, setCards] = useState<BusinessCard[]>([]);
  const [generatedHtml, setGeneratedHtml] = useState<string>("");
  const [liveUrl, setLiveUrl] = useState<string>("");
  const [error, setError] = useState<string>("");
  const timerRefs = useRef<ReturnType<typeof setTimeout>[]>([]);
  const abortRef = useRef(false);

  const reset = useCallback(() => {
    timerRefs.current.forEach(clearTimeout);
    timerRefs.current = [];
    abortRef.current = false;
    setStages(INITIAL_STAGES.map(s => ({ ...s, status: "waiting" })));
    setCards([]);
    setGeneratedHtml("");
    setLiveUrl("");
    setError("");
  }, []);

  const start = useCallback(async (url: string, _sourceType: SourceType, subdomain: string) => {
    reset();

    // Helper to advance a stage to active/complete with timing
    const activateStage = (index: number) => {
      setStages(prev => prev.map((s, j) => (j === index ? { ...s, status: "active" } : s)));
    };
    const completeStage = (index: number) => {
      setStages(prev => prev.map((s, j) => (j === index ? { ...s, status: "complete" } : s)));
    };
    const errorStage = (index: number) => {
      setStages(prev => prev.map((s, j) => (j === index ? { ...s, status: "error" } : s)));
    };
    const addCard = (card: BusinessCard) => {
      setCards(prev => [...prev, card]);
    };

    const wait = (ms: number) => new Promise<void>(resolve => {
      const t = setTimeout(resolve, ms);
      timerRefs.current.push(t);
    });

    try {
      // --- Stage 1: Scrape ---
      activateStage(0);

      const scrapeRes = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, sourceType: "website" }),
      });

      if (!scrapeRes.ok) {
        const errData = await scrapeRes.json().catch(() => ({ error: "Scrape request failed" }));
        throw new Error(errData.error || `Scrape failed (${scrapeRes.status})`);
      }

      const { dnaHub } = await scrapeRes.json() as { dnaHub: DnaHub };
      if (!dnaHub) throw new Error("No data returned from scrape");

      if (abortRef.current) return;

      // Build all cards from real data
      const allCards = buildCards(dnaHub);

      // Complete stage 0, animate remaining stages with cards
      completeStage(0);
      addCard(allCards[0]); // identity

      await wait(1200);
      if (abortRef.current) return;

      // Stage 1: Extracting business data
      activateStage(1);
      await wait(800);
      completeStage(1);
      addCard(allCards[1]); // contact

      await wait(1200);
      if (abortRef.current) return;

      // Stage 2: Pulling reviews
      activateStage(2);
      await wait(800);
      completeStage(2);
      addCard(allCards[2]); // hours

      await wait(1200);
      if (abortRef.current) return;

      // Stage 3: Gathering photos
      activateStage(3);
      await wait(800);
      completeStage(3);
      addCard(allCards[3]); // review

      await wait(1200);
      if (abortRef.current) return;

      // Stage 4: Identifying services
      activateStage(4);
      await wait(800);
      completeStage(4);
      addCard(allCards[4]); // photos

      await wait(1200);
      if (abortRef.current) return;

      // Stage 5: Finalizing — actually generate + deploy in parallel with animation
      activateStage(5);

      // Fire generate + deploy
      const generateRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dnaHub }),
      });

      if (!generateRes.ok) {
        const errData = await generateRes.json().catch(() => ({ error: "Generate request failed" }));
        throw new Error(errData.error || `Generate failed (${generateRes.status})`);
      }

      const { html } = await generateRes.json() as { html: string };
      if (!html) throw new Error("No HTML returned from generate");

      if (abortRef.current) return;
      setGeneratedHtml(html);

      // Deploy
      const deployRes = await fetch("/api/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subdomain, html }),
      });

      if (!deployRes.ok) {
        const errData = await deployRes.json().catch(() => ({ error: "Deploy request failed" }));
        throw new Error(errData.error || `Deploy failed (${deployRes.status})`);
      }

      const { url: deployedUrl } = await deployRes.json() as { url: string };
      if (deployedUrl) setLiveUrl(deployedUrl);

      if (abortRef.current) return;

      // Complete final stage + last card
      completeStage(5);
      addCard(allCards[5]); // services

    } catch (err) {
      const msg = err instanceof Error ? err.message : "Pipeline failed";
      setError(msg);
      console.error("[pipeline]", msg);

      // Mark the current active stage as error, complete the rest
      setStages(prev => {
        const activeIdx = prev.findIndex(s => s.status === "active");
        if (activeIdx >= 0) {
          return prev.map((s, j) => {
            if (j === activeIdx) return { ...s, status: "error" as const };
            if (j > activeIdx) return { ...s, status: "complete" as const };
            return s;
          });
        }
        // If no active stage, mark all remaining as complete so onComplete fires
        return prev.map(s => s.status === "waiting" ? { ...s, status: "complete" as const } : s);
      });
    }
  }, [reset]);

  return { stages, cards, generatedHtml, liveUrl, error, start, reset };
}

export default function BuilderPage() {
  const [step, setStep] = useState<Step>("input");
  const [url, setUrl] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("gbp");
  const [subdomain, setSubdomain] = useState("");
  const { stages, cards, generatedHtml, liveUrl, start: startPipeline } = useRealPipeline();

  const handleUrlSubmit = useCallback((submittedUrl: string, type: SourceType) => {
    setUrl(submittedUrl);
    setSourceType(type);
    setStep("subdomain");
  }, []);

  const handleSubdomainClaim = useCallback((claimed: string) => {
    setSubdomain(claimed);
    setStep("scraping");
    startPipeline(url, sourceType, claimed);
  }, [startPipeline, url, sourceType]);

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

          {/* STEP 3: Preview Reveal — component handles its own fixed viewport */}
          {step === "preview" && (
            <motion.div key="preview" {...stepTransition}>
              <PreviewReveal
                subdomain={subdomain}
                previewHtml={generatedHtml}
                liveUrl={liveUrl}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
