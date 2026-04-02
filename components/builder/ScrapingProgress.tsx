"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Star } from "lucide-react";

export interface ScrapeStage {
  label: string;
  status: "waiting" | "active" | "complete" | "error";
}

export interface BusinessCard {
  type: "identity" | "contact" | "hours" | "review" | "photos" | "services";
  data: Record<string, unknown>;
}

interface ScrapingProgressProps {
  stages: ScrapeStage[];
  cards: BusinessCard[];
  onComplete: () => void;
}

const cardTransition = {
  initial: { x: 40, opacity: 0, scale: 0.96 },
  animate: { x: 0, opacity: 1, scale: 1 },
  exit: { x: -20, opacity: 0, scale: 0.98 },
  transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
};

function IdentityCard({ data }: { data: Record<string, unknown> }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      <h3 style={{ fontSize: "1.5rem", fontWeight: 600, letterSpacing: "-0.03em", margin: 0 }}>
        {data.name as string}
      </h3>
      {Boolean(data.category) && (
        <span style={{
          fontSize: "0.6875rem",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          padding: "0.25rem 0.625rem",
          background: "rgba(245,245,245,0.06)",
          borderRadius: "4px",
          color: "var(--fg-muted)",
          alignSelf: "flex-start",
        }}>
          {data.category as string}
        </span>
      )}
      {Boolean(data.rating) && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <div style={{ display: "flex", gap: "2px" }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} size={12} style={{
                fill: i < Math.round(data.rating as number) ? "#eab308" : "transparent",
                color: i < Math.round(data.rating as number) ? "#eab308" : "rgba(245,245,245,0.15)",
              }} />
            ))}
          </div>
          <span style={{ fontSize: "0.8125rem", color: "var(--fg-muted)" }}>
            {data.rating as number} &middot; {data.reviewCount as number} reviews
          </span>
        </div>
      )}
    </div>
  );
}

function ContactCard({ data }: { data: Record<string, unknown> }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      <p style={{ fontSize: "0.875rem", margin: 0 }}>{data.phone as string}</p>
      <p style={{ fontSize: "0.8125rem", color: "var(--fg-muted)", margin: 0 }}>{data.address as string}</p>
      {Boolean(data.website) && (
        <p style={{ fontSize: "0.8125rem", color: "var(--fg-muted)", margin: 0 }}>{data.website as string}</p>
      )}
    </div>
  );
}

function HoursCard({ data }: { data: Record<string, unknown> }) {
  const hours = data.hours as Record<string, { open: string; close: string } | null> | undefined;
  if (!hours) return null;
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "0.25rem 1rem" }}>
      {days.map((day, i) => (
        <div key={day} style={{ display: "contents" }}>
          <span style={{ fontSize: "0.8125rem", fontWeight: 500 }}>{dayLabels[i]}</span>
          <span style={{ fontSize: "0.8125rem", color: "var(--fg-muted)" }}>
            {hours[day] ? `${hours[day]!.open} - ${hours[day]!.close}` : "Closed"}
          </span>
        </div>
      ))}
    </div>
  );
}

function ReviewCard({ data }: { data: Record<string, unknown> }) {
  const text = data.text as string;
  const words = text.split(" ");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      <div style={{ display: "flex", gap: "2px" }}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} size={12} style={{
            fill: i < (data.rating as number) ? "#eab308" : "transparent",
            color: i < (data.rating as number) ? "#eab308" : "rgba(245,245,245,0.15)",
          }} />
        ))}
      </div>
      <motion.p
        initial="hidden"
        animate="visible"
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.05, delayChildren: 0.2 } },
        }}
        style={{ fontSize: "0.9375rem", fontStyle: "italic", lineHeight: 1.7, margin: 0 }}
      >
        {words.map((word, i) => (
          <motion.span
            key={i}
            variants={{
              hidden: { opacity: 0.15 },
              visible: { opacity: 1, transition: { duration: 0.3, ease: "easeOut" } },
            }}
            style={{ display: "inline" }}
          >
            {i === 0 ? `\u201C${word}` : i === words.length - 1 ? `${word}\u201D` : word}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        ))}
      </motion.p>
      <span style={{ fontSize: "0.75rem", color: "var(--fg-muted)" }}>{data.author as string}</span>
    </div>
  );
}

function PhotosCard({ data }: { data: Record<string, unknown> }) {
  const photos = data.photos as string[];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem" }}>
      {photos.slice(0, 6).map((url, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.15, duration: 0.4 }}
          style={{
            aspectRatio: "1",
            borderRadius: "8px",
            overflow: "hidden",
            background: "rgba(245,245,245,0.05)",
          }}
        >
          <img
            src={url}
            alt=""
            loading="lazy"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </motion.div>
      ))}
    </div>
  );
}

function ServicesCard({ data }: { data: Record<string, unknown> }) {
  const services = data.services as { name: string; description?: string }[];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      {services.map((s, i) => (
        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem" }}>
          <Check size={12} style={{ color: "var(--fg)", flexShrink: 0, marginTop: "3px" }} />
          <div>
            <span style={{ fontSize: "0.875rem" }}>{s.name}</span>
            {s.description && (
              <p style={{ fontSize: "0.75rem", color: "var(--fg-muted)", margin: "0.125rem 0 0" }}>{s.description}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

const cardLabels: Record<BusinessCard["type"], string> = {
  identity: "Business",
  contact: "Contact & Location",
  hours: "Hours",
  review: "Top Review",
  photos: "Photos",
  services: "Services",
};

const cardComponents: Record<BusinessCard["type"], React.FC<{ data: Record<string, unknown> }>> = {
  identity: IdentityCard,
  contact: ContactCard,
  hours: HoursCard,
  review: ReviewCard,
  photos: PhotosCard,
  services: ServicesCard,
};

export default function ScrapingProgress({ stages, cards, onComplete }: ScrapingProgressProps) {
  const completedCount = stages.filter((s) => s.status === "complete").length;
  const progress = Math.round((completedCount / stages.length) * 100);
  const prevCardsLen = useRef(0);

  useEffect(() => {
    if (stages.every((s) => s.status === "complete" || s.status === "error")) {
      const timer = setTimeout(onComplete, 1500);
      return () => clearTimeout(timer);
    }
  }, [stages, onComplete]);

  useEffect(() => {
    prevCardsLen.current = cards.length;
  }, [cards.length]);

  return (
    <div style={{ width: "100%", maxWidth: "1000px", margin: "0 auto" }}>
      {/* Progress bar */}
      <div style={{
        height: "2px",
        background: "var(--border)",
        borderRadius: "1px",
        overflow: "hidden",
        marginBottom: "3rem",
      }}>
        <motion.div
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          style={{ height: "100%", background: "var(--fg)" }}
        />
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "280px 1fr",
        gap: "3rem",
        alignItems: "start",
      }}>
        {/* Left: Progress stepper */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0", position: "relative" }}>
          {stages.map((stage, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.875rem 0",
                position: "relative",
              }}
            >
              {/* Connector line */}
              {i < stages.length - 1 && (
                <div style={{
                  position: "absolute",
                  left: "7px",
                  top: "calc(50% + 10px)",
                  width: "1px",
                  height: "calc(100% - 10px)",
                  background: stage.status === "complete" ? "rgba(245,245,245,0.2)" : "var(--border)",
                  transition: "background 0.5s ease",
                }} />
              )}

              {/* Dot */}
              <div style={{ position: "relative", width: "15px", height: "15px", flexShrink: 0 }}>
                {stage.status === "active" && (
                  <motion.div
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    style={{
                      width: "15px",
                      height: "15px",
                      borderRadius: "50%",
                      background: "var(--fg)",
                    }}
                  />
                )}
                {stage.status === "complete" && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", bounce: 0.5, duration: 0.5 }}
                    style={{
                      width: "15px",
                      height: "15px",
                      borderRadius: "50%",
                      background: "#4ade80",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Check size={9} style={{ color: "#0a0a0a" }} />
                  </motion.div>
                )}
                {stage.status === "error" && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    style={{
                      width: "15px",
                      height: "15px",
                      borderRadius: "50%",
                      background: "rgba(248,113,113,0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <X size={9} style={{ color: "#f87171" }} />
                  </motion.div>
                )}
                {stage.status === "waiting" && (
                  <div style={{
                    width: "15px",
                    height: "15px",
                    borderRadius: "50%",
                    border: "1px solid var(--border)",
                  }} />
                )}
              </div>

              {/* Label */}
              <span style={{
                fontSize: "0.8125rem",
                color: stage.status === "waiting" ? "var(--fg-subtle)" :
                       stage.status === "error" ? "#f87171" : "var(--fg-muted)",
                transition: "color 0.3s ease",
              }}>
                {stage.label}
                {stage.status === "error" && (
                  <span style={{ fontSize: "0.6875rem", marginLeft: "0.5rem", opacity: 0.7 }}>(using defaults)</span>
                )}
              </span>
            </div>
          ))}
        </div>

        {/* Right: Data cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <AnimatePresence>
            {cards.map((card, i) => {
              const CardContent = cardComponents[card.type];
              return (
                <motion.div
                  key={card.type}
                  {...cardTransition}
                  transition={{ ...cardTransition.transition, delay: i >= prevCardsLen.current ? 0.2 : 0 }}
                  style={{
                    background: "rgba(245,245,245,0.03)",
                    border: "1px solid var(--border)",
                    borderRadius: "1rem",
                    padding: "1.5rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.75rem",
                  }}
                >
                  <span style={{
                    fontSize: "0.6875rem",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "var(--fg-subtle)",
                  }}>
                    {cardLabels[card.type]}
                  </span>
                  <CardContent data={card.data} />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
