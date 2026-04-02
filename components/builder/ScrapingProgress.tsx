"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Star, Building2, Phone, Clock, MessageSquareQuote, Images, Wrench, MapPin, Globe } from "lucide-react";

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

const iconBox = {
  width: "36px",
  height: "36px",
  borderRadius: "10px",
  background: "rgba(245,245,245,0.05)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
} as const;

function IdentityCard({ data }: { data: Record<string, unknown> }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        <div style={{ ...iconBox, background: "rgba(99,102,241,0.15)" }}>
          <Building2 size={18} style={{ color: "#818cf8" }} />
        </div>
        <div>
          <h3 style={{ fontSize: "1.375rem", fontWeight: 600, letterSpacing: "-0.03em", margin: 0 }}>
            {data.name as string}
          </h3>
          {Boolean(data.category) && (
            <span style={{ fontSize: "0.75rem", color: "var(--fg-muted)", letterSpacing: "0.02em" }}>
              {data.category as string}
            </span>
          )}
        </div>
      </div>
      {Boolean(data.rating) && (
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          padding: "0.75rem 1rem",
          background: "rgba(234,179,8,0.06)",
          borderRadius: "8px",
          border: "1px solid rgba(234,179,8,0.1)",
        }}>
          <div style={{ display: "flex", gap: "2px" }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} size={14} style={{
                fill: i < Math.round(data.rating as number) ? "#eab308" : "transparent",
                color: i < Math.round(data.rating as number) ? "#eab308" : "rgba(245,245,245,0.15)",
              }} />
            ))}
          </div>
          <span style={{ fontSize: "0.875rem", fontWeight: 500 }}>
            {data.rating as number}
          </span>
          <span style={{ fontSize: "0.8125rem", color: "var(--fg-muted)" }}>
            {data.reviewCount as number} reviews
          </span>
        </div>
      )}
    </div>
  );
}

function ContactCard({ data }: { data: Record<string, unknown> }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <div style={{ ...iconBox, background: "rgba(74,222,128,0.1)" }}>
          <Phone size={16} style={{ color: "#4ade80" }} />
        </div>
        <span style={{ fontSize: "1rem", fontWeight: 500 }}>{data.phone as string}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <div style={iconBox}>
          <MapPin size={16} style={{ color: "var(--fg-muted)" }} />
        </div>
        <span style={{ fontSize: "0.8125rem", color: "var(--fg-muted)" }}>{data.address as string}</span>
      </div>
      {Boolean(data.website) && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={iconBox}>
            <Globe size={16} style={{ color: "var(--fg-muted)" }} />
          </div>
          <span style={{ fontSize: "0.8125rem", color: "var(--fg-muted)" }}>{data.website as string}</span>
        </div>
      )}
    </div>
  );
}

function HoursCard({ data }: { data: Record<string, unknown> }) {
  const hours = data.hours as Record<string, { open: string; close: string } | null> | undefined;
  if (!hours) return null;
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      {days.map((day, i) => {
        const isToday = day === today;
        const isOpen = !!hours[day];
        return (
          <div key={day} style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "0.375rem 0.625rem",
            borderRadius: "6px",
            background: isToday ? "rgba(74,222,128,0.06)" : "transparent",
            border: isToday ? "1px solid rgba(74,222,128,0.1)" : "1px solid transparent",
          }}>
            <span style={{
              fontSize: "0.8125rem",
              fontWeight: isToday ? 600 : 400,
              color: isToday ? "var(--fg)" : "var(--fg-muted)",
            }}>
              {dayLabels[i]}
              {isToday && <span style={{ fontSize: "0.625rem", marginLeft: "0.5rem", color: "#4ade80", fontWeight: 500 }}>TODAY</span>}
            </span>
            <span style={{
              fontSize: "0.8125rem",
              color: isOpen ? (isToday ? "var(--fg)" : "var(--fg-muted)") : "rgba(248,113,113,0.7)",
              fontWeight: isToday ? 500 : 400,
            }}>
              {isOpen ? `${hours[day]!.open} - ${hours[day]!.close}` : "Closed"}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ReviewCard({ data }: { data: Record<string, unknown> }) {
  const text = data.text as string;
  const words = text.split(" ");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "2px" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} size={14} style={{
              fill: i < (data.rating as number) ? "#eab308" : "transparent",
              color: i < (data.rating as number) ? "#eab308" : "rgba(245,245,245,0.15)",
            }} />
          ))}
        </div>
      </div>
      <div style={{ borderLeft: "2px solid rgba(245,245,245,0.1)", paddingLeft: "1rem" }}>
        <motion.p
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.05, delayChildren: 0.2 } },
          }}
          style={{ fontSize: "0.9375rem", fontStyle: "italic", lineHeight: 1.7, margin: 0, color: "var(--fg)" }}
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
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <div style={{
          width: "28px",
          height: "28px",
          borderRadius: "50%",
          background: "rgba(245,245,245,0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "0.6875rem",
          fontWeight: 600,
          color: "var(--fg-muted)",
        }}>
          {(data.author as string).charAt(0)}
        </div>
        <span style={{ fontSize: "0.8125rem", color: "var(--fg-muted)" }}>{data.author as string}</span>
      </div>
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
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: i * 0.12, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          style={{
            aspectRatio: "1",
            borderRadius: "10px",
            overflow: "hidden",
            background: "rgba(245,245,245,0.05)",
            border: "1px solid var(--border)",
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
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
      {services.map((s, i) => (
        <div key={i} style={{
          padding: "0.875rem",
          borderRadius: "8px",
          background: "rgba(245,245,245,0.02)",
          border: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          gap: "0.25rem",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Wrench size={12} style={{ color: "var(--fg-muted)" }} />
            <span style={{ fontSize: "0.8125rem", fontWeight: 500 }}>{s.name}</span>
          </div>
          {s.description && (
            <p style={{ fontSize: "0.6875rem", color: "var(--fg-muted)", margin: 0, paddingLeft: "1.25rem" }}>{s.description}</p>
          )}
        </div>
      ))}
    </div>
  );
}

const cardLabels: Record<BusinessCard["type"], { label: string; Icon: typeof Building2 }> = {
  identity: { label: "Business", Icon: Building2 },
  contact: { label: "Contact & Location", Icon: Phone },
  hours: { label: "Hours", Icon: Clock },
  review: { label: "Top Review", Icon: MessageSquareQuote },
  photos: { label: "Photos", Icon: Images },
  services: { label: "Services", Icon: Wrench },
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
                  {(() => {
                    const { label, Icon } = cardLabels[card.type];
                    return (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Icon size={11} style={{ color: "var(--fg-subtle)" }} />
                        <span style={{
                          fontSize: "0.6875rem",
                          letterSpacing: "0.1em",
                          textTransform: "uppercase",
                          color: "var(--fg-subtle)",
                        }}>
                          {label}
                        </span>
                      </div>
                    );
                  })()}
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
