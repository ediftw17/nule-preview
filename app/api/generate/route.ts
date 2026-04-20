import { NextRequest, NextResponse } from "next/server";

// --- Types ---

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

// --- Theme selection ---

interface Theme {
  primary: string;
  primaryDark: string;
  accent: string;
  accentHover: string;
  heroBg: string;
  font: string;
  fontUrl: string;
}

function selectTheme(category: string, name: string): Theme {
  const text = (category + " " + name).toLowerCase();

  if (/hvac|air.?condition|heating|cooling|furnace|ac\s/.test(text)) {
    return {
      primary: "#1a4fa0",
      primaryDark: "#153d7a",
      accent: "#f97316",
      accentHover: "#ea580c",
      heroBg: "linear-gradient(135deg, #1a4fa0 0%, #2563eb 100%)",
      font: "Inter",
      fontUrl: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
    };
  }

  if (/dental|dentist|teeth|orthodont|oral/.test(text)) {
    return {
      primary: "#0d9488",
      primaryDark: "#0f766e",
      accent: "#14b8a6",
      accentHover: "#0d9488",
      heroBg: "linear-gradient(135deg, #0d9488 0%, #2dd4bf 100%)",
      font: "Inter",
      fontUrl: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
    };
  }

  if (/plumb|drain|pipe|sewer|water.?heater/.test(text)) {
    return {
      primary: "#1e3a5f",
      primaryDark: "#172d4a",
      accent: "#dc2626",
      accentHover: "#b91c1c",
      heroBg: "linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)",
      font: "Inter",
      fontUrl: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
    };
  }

  if (/law|attorney|legal|lawyer|firm/.test(text)) {
    return {
      primary: "#1a1a2e",
      primaryDark: "#0f0f1a",
      accent: "#d4a843",
      accentHover: "#c49b38",
      heroBg: "linear-gradient(135deg, #1a1a2e 0%, #2d2d44 100%)",
      font: "Playfair Display",
      fontUrl: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap",
    };
  }

  // Default: neutral dark + warm accent
  return {
    primary: "#18181b",
    primaryDark: "#09090b",
    accent: "#f97316",
    accentHover: "#ea580c",
    heroBg: "linear-gradient(135deg, #18181b 0%, #3f3f46 100%)",
    font: "Inter",
    fontUrl: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
  };
}

// --- HTML generation ---

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function generateStars(rating: number): string {
  return Array.from({ length: 5 })
    .map((_, i) => i < Math.round(rating) ? "&#9733;" : "&#9734;")
    .join("");
}

function generateHtml(hub: DnaHub): string {
  const theme = selectTheme(hub.category, hub.name);
  const isLawFont = theme.font === "Playfair Display";
  const headingFont = isLawFont ? `'Playfair Display', Georgia, serif` : `'${theme.font}', system-ui, sans-serif`;
  const bodyFont = `'Inter', system-ui, -apple-system, sans-serif`;

  const phoneDigits = hub.phone.replace(/\D/g, "");
  const hasReviews = hub.reviews.length > 0;
  const hasRating = hub.rating > 0;
  const hasHours = Object.values(hub.hours).some(v => v !== null);
  const hasPhone = hub.phone.length > 0;
  const hasAddress = hub.address.length > 0;

  // Services grid
  const servicesHtml = hub.services
    .map(
      (s) => `
      <div class="service-card">
        <h4>${escHtml(s.name)}</h4>
        <p>${escHtml(s.description)}</p>
      </div>`
    )
    .join("");

  // Reviews section
  let reviewsHtml = "";
  if (hasReviews) {
    const review = hub.reviews[0];
    reviewsHtml = `
    <section class="reviews">
      <div class="container">
        <h3>What Our Customers Say</h3>
        ${hasRating ? `<div class="rating-badge"><span class="stars">${generateStars(hub.rating)}</span><span class="rating-text">${hub.rating} out of 5</span>${hub.reviewCount > 0 ? `<span class="review-count">${hub.reviewCount} reviews</span>` : ""}</div>` : ""}
        <blockquote>
          <p>&ldquo;${escHtml(review.text)}&rdquo;</p>
          <cite>&mdash; ${escHtml(review.author)}</cite>
        </blockquote>
      </div>
    </section>`;
  } else if (hasRating) {
    reviewsHtml = `
    <section class="reviews">
      <div class="container">
        <h3>Customer Rating</h3>
        <div class="rating-badge"><span class="stars">${generateStars(hub.rating)}</span><span class="rating-text">${hub.rating} out of 5</span>${hub.reviewCount > 0 ? `<span class="review-count">${hub.reviewCount} reviews</span>` : ""}</div>
      </div>
    </section>`;
  }

  // Hours table
  let hoursHtml = "";
  if (hasHours) {
    const dayLabels: Record<string, string> = {
      monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday",
      thursday: "Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday",
    };
    const rows = Object.entries(hub.hours)
      .map(([day, h]) => {
        const label = dayLabels[day] || day;
        return `<tr><td>${label}</td><td>${h ? `${h.open} &ndash; ${h.close}` : "Closed"}</td></tr>`;
      })
      .join("");
    hoursHtml = `
    <section class="hours">
      <div class="container">
        <h3>Business Hours</h3>
        <table class="hours-table">
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>`;
  }

  // Photos gallery
  let photosHtml = "";
  if (hub.photos.length > 0) {
    const imgs = hub.photos
      .slice(0, 6)
      .map((url) => `<div class="photo-item"><img src="${escHtml(url)}" alt="${escHtml(hub.name)}" loading="lazy" /></div>`)
      .join("");
    photosHtml = `
    <section class="photos">
      <div class="container">
        <h3>Gallery</h3>
        <div class="photo-grid">${imgs}</div>
      </div>
    </section>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${escHtml(hub.tagline)} - ${escHtml(hub.name)}">
<title>${escHtml(hub.name)} - ${escHtml(hub.category)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${theme.fontUrl}" rel="stylesheet">
<style>
*, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  font-family: ${bodyFont};
  color: #1a1a1a;
  background: #ffffff;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
.container { max-width: 960px; margin: 0 auto; padding: 0 1.5rem; }

/* Nav */
nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: ${theme.primary};
  color: #fff;
  position: sticky;
  top: 0;
  z-index: 100;
}
nav .brand {
  font-family: ${headingFont};
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}
nav .nav-links { display: flex; align-items: center; gap: 1.5rem; }
nav .nav-links a {
  color: rgba(255,255,255,0.85);
  text-decoration: none;
  font-size: 0.8125rem;
  font-weight: 500;
  transition: color 0.2s;
}
nav .nav-links a:hover { color: #fff; }
nav .phone-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 1.25rem;
  background: rgba(255,255,255,0.15);
  color: #fff;
  text-decoration: none;
  border-radius: 6px;
  font-size: 0.8125rem;
  font-weight: 500;
  transition: background 0.2s;
  backdrop-filter: blur(4px);
}
nav .phone-cta:hover { background: rgba(255,255,255,0.25); }

/* Hero */
.hero {
  padding: 5rem 2rem;
  text-align: center;
  background: ${theme.heroBg};
  color: #fff;
  position: relative;
  overflow: hidden;
}
.hero::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 80px;
  background: linear-gradient(to top, rgba(255,255,255,0.05), transparent);
}
.hero h1 {
  font-family: ${headingFont};
  font-size: clamp(2rem, 5vw, 3rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  margin-bottom: 1rem;
  line-height: 1.15;
}
.hero p {
  font-size: 1.125rem;
  opacity: 0.9;
  max-width: 560px;
  margin: 0 auto 2rem;
  line-height: 1.7;
}
.hero .cta-btn {
  display: inline-block;
  padding: 0.875rem 2.25rem;
  background: ${theme.accent};
  color: #fff;
  text-decoration: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 1rem;
  transition: background 0.2s, transform 0.15s;
}
.hero .cta-btn:hover { background: ${theme.accentHover}; transform: translateY(-1px); }

/* Services */
.services { padding: 4.5rem 0; }
.services h3, .reviews h3, .hours h3, .photos h3 {
  font-family: ${headingFont};
  font-size: 1.5rem;
  font-weight: 600;
  text-align: center;
  margin-bottom: 2.5rem;
  letter-spacing: -0.02em;
}
.services-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
}
.service-card {
  padding: 1.75rem;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.service-card:hover {
  border-color: ${theme.accent};
  box-shadow: 0 4px 12px rgba(0,0,0,0.06);
}
.service-card h4 {
  font-size: 1rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
  color: #111;
}
.service-card p {
  font-size: 0.875rem;
  color: #6b7280;
  line-height: 1.5;
}

/* Reviews */
.reviews {
  padding: 4rem 0;
  background: #f9fafb;
  text-align: center;
}
.rating-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  margin-bottom: 2rem;
  padding: 0.5rem 1rem;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}
.stars { color: #eab308; font-size: 1.125rem; letter-spacing: 2px; }
.rating-text { font-size: 0.875rem; font-weight: 600; color: #374151; }
.review-count { font-size: 0.8125rem; color: #9ca3af; }
blockquote {
  max-width: 560px;
  margin: 0 auto;
}
blockquote p {
  font-size: 1.0625rem;
  font-style: italic;
  line-height: 1.8;
  color: #374151;
  margin-bottom: 1rem;
}
blockquote cite {
  font-size: 0.875rem;
  color: #9ca3af;
  font-style: normal;
}

/* Hours */
.hours { padding: 4rem 0; }
.hours-table {
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
  border-collapse: collapse;
}
.hours-table td {
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
  border-bottom: 1px solid #f3f4f6;
}
.hours-table td:first-child { font-weight: 500; color: #374151; }
.hours-table td:last-child { text-align: right; color: #6b7280; }

/* Photos */
.photos { padding: 4rem 0; background: #f9fafb; }
.photo-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}
.photo-item {
  aspect-ratio: 1;
  border-radius: 12px;
  overflow: hidden;
}
.photo-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}
.photo-item:hover img { transform: scale(1.05); }

/* Footer */
footer {
  padding: 2.5rem 2rem;
  text-align: center;
  background: ${theme.primaryDark};
  color: rgba(255,255,255,0.5);
  font-size: 0.8125rem;
}
footer a {
  color: rgba(255,255,255,0.5);
  text-decoration: none;
  transition: color 0.2s;
}
footer a:hover { color: rgba(255,255,255,0.8); }
footer .footer-links {
  display: flex;
  justify-content: center;
  gap: 1.5rem;
  margin-bottom: 1rem;
}

/* Mobile */
@media (max-width: 640px) {
  nav { padding: 0.875rem 1.25rem; }
  nav .nav-links a { display: none; }
  .hero { padding: 3.5rem 1.5rem; }
  .services-grid { grid-template-columns: 1fr; }
  .photo-grid { grid-template-columns: repeat(2, 1fr); }
  .hours-table { max-width: 100%; }
}
</style>
</head>
<body>

<nav>
  <span class="brand">${escHtml(hub.name)}</span>
  <div class="nav-links">
    <a href="#services">Services</a>
    ${hasHours ? `<a href="#hours">Hours</a>` : ""}
    ${hasPhone ? `<a href="tel:${escHtml(phoneDigits)}" class="phone-cta">&#9742; ${escHtml(hub.phone)}</a>` : ""}
  </div>
</nav>

<section class="hero">
  <div class="container">
    <h1>${escHtml(hub.tagline)}</h1>
    <p>${escHtml(hub.category)} serving ${hasAddress ? escHtml(hub.address.split(",").slice(-2).join(",").trim()) : "your area"}. ${hasRating ? `Rated ${hub.rating} stars by ${hub.reviewCount}+ customers.` : "Trusted by local customers."}</p>
    ${hasPhone
      ? `<a href="tel:${escHtml(phoneDigits)}" class="cta-btn">Call Now</a>`
      : `<a href="#services" class="cta-btn">Our Services</a>`
    }
  </div>
</section>

<section class="services" id="services">
  <div class="container">
    <h3>Our Services</h3>
    <div class="services-grid">${servicesHtml}</div>
  </div>
</section>

${reviewsHtml}

${photosHtml}

${hasHours ? `<div id="hours">${hoursHtml}</div>` : ""}

<footer>
  <div class="footer-links">
    ${hasPhone ? `<a href="tel:${escHtml(phoneDigits)}">${escHtml(hub.phone)}</a>` : ""}
    ${hasAddress ? `<span>${escHtml(hub.address)}</span>` : ""}
  </div>
  <p>&copy; ${new Date().getFullYear()} ${escHtml(hub.name)} &middot; Powered by <a href="https://nule.io">Nule</a></p>
</footer>

</body>
</html>`;
}

// --- Route handler ---

export async function POST(req: NextRequest) {
  try {
    const { dnaHub } = await req.json();

    if (!dnaHub) {
      return NextResponse.json({ error: "DNA hub data is required" }, { status: 400 });
    }

    const html = generateHtml(dnaHub as DnaHub);

    return NextResponse.json({ html });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Generation failed: ${message}` },
      { status: 500 }
    );
  }
}
