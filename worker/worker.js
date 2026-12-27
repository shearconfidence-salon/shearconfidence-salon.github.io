const FRESHA_URL = "https://www.fresha.com/a/shear-confidence-fayette-106-east-7th-street-vtdhahzx";
const STYLIST_URLS = {
  dyanna: "https://www.fresha.com/p/dyanna-mcgrane-2190899",
  michelle: "https://www.fresha.com/p/michelle-whitlock-2190900"
};

function walk(value, visit) {
  if (!value || typeof value !== "object") return;
  visit(value);
  if (Array.isArray(value)) value.forEach((item) => walk(item, visit));
  else Object.values(value).forEach((item) => walk(item, visit));
}

function decodeEntities(value) {
  return String(value || "")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}

function parseJsonLd(html) {
  const records = [];
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = re.exec(html))) {
    try { records.push(JSON.parse(decodeEntities(match[1]))); } catch (_) {}
  }
  return records;
}

function extractOpeningStatus(html) {
  const match = html.match(/<p\b[^>]*data-qa=["']opening-times["'][^>]*>([\s\S]*?)<\/p>/i);
  if (!match) return { status: null, state: "unknown" };
  const label = decodeEntities(match[1].replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
  const state = /^open/i.test(label) ? "open" : /^closed/i.test(label) ? "closed" : "unknown";
  return { status: label || null, state };
}

function extractOpeningTimes(records, html) {
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const result = {};
  const dayName = (value) => {
    const name = String(value || "").split("/").pop().split("#").pop().toLowerCase();
    return days.find((day) => day.toLowerCase() === name) || null;
  };
  const formatTime = (value) => {
    const match = String(value || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return String(value || "");
    const hour = Number(match[1]);
    const suffix = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return displayHour + (match[2] === "00" ? ":00" : ":" + match[2]) + " " + suffix;
  };

  walk(records, (node) => {
    const specs = node.openingHoursSpecification
      ? (Array.isArray(node.openingHoursSpecification) ? node.openingHoursSpecification : [node.openingHoursSpecification])
      : [];
    specs.forEach((spec) => {
      const dayValues = Array.isArray(spec.dayOfWeek) ? spec.dayOfWeek : [spec.dayOfWeek];
      dayValues.forEach((rawDay) => {
        const day = dayName(rawDay);
        if (!day) return;
        result[day] = spec.opens && spec.closes
          ? formatTime(spec.opens) + " - " + formatTime(spec.closes)
          : "Closed";
      });
    });
  });
  if (days.every((day) => result[day])) return result;

  // Fresha currently publishes its weekly schedule in the visible "Opening times" section.
  const marker = html.toLowerCase().indexOf("opening times");
  if (marker >= 0) {
    const section = html.slice(marker, marker + 24000);
    const text = decodeEntities(section
      .replace(/<br\b[^>]*>/gi, " ")
      .replace(/<\/(?:li|p|div|h[1-6])>/gi, " ")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " "));
    const pattern = /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b\s*(Closed|\d{1,2}:?\d{0,2}\s*[AP]M\s*[-–]\s*\d{1,2}:?\d{0,2}\s*[AP]M)/gi;
    let match;
    while ((match = pattern.exec(text))) {
      const day = days.find((candidate) => candidate.toLowerCase() === match[1].toLowerCase());
      if (day) result[day] = match[2].replace(/\s*[-–]\s*/, " - ").replace(/\s+/g, " ").trim();
    }
  }
  return days.every((day) => result[day]) ? result : null;
}

function extractHours(html) {
  const match = html.match(/<meta\b[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
  if (!match) return null;
  const description = decodeEntities(match[1]);
  const hours = description.match(/(?:Open|Opens)\s+(.+?)(?:;|\.|$)/i);
  return hours ? hours[1].trim() : null;
}

function normalizeBusiness(records, html) {
  let business = null;
  const offers = [];
  const employees = [];
  walk(records, (node) => {
    const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
    if (!business && types.some((type) => ["HealthAndBeautyBusiness", "HairSalon", "BeautySalon"].includes(type))) business = node;
    if (types.includes("Offer") && node.itemOffered) {
      const service = node.itemOffered;
      const duration = service.additionalProperty && (Array.isArray(service.additionalProperty) ? service.additionalProperty : [service.additionalProperty]).find((p) => /duration/i.test(p.name || ""));
      const rawUrl = node.url || "";
      offers.push({
        id: (node["@id"] || "").replace(/^#offer-/, ""),
        name: decodeEntities(service.name),
        description: decodeEntities(service.description || ""),
        category: decodeEntities(service.category || "Other"),
        price: Number(node.price),
        currency: node.priceCurrency || "USD",
        duration: duration ? duration.value : null,
        bookingUrl: rawUrl ? new URL(rawUrl, FRESHA_URL).toString() : null,
        available: !node.availability || /InStock|OnlineOnly/i.test(node.availability)
      });
    }
    if (types.includes("Person") && node.worksFor && node.name) {
      employees.push({ name: decodeEntities(node.name), role: decodeEntities(node.jobTitle || ""), id: node["@id"] || "" });
    }
  });
  const offerMap = new Map();
  offers.filter((o) => o.name && o.bookingUrl).forEach((offer) => {
    const key = offer.id || offer.bookingUrl;
    const existing = offerMap.get(key);
    if (!existing || (existing.category === "Featured" && offer.category !== "Featured")) offerMap.set(key, offer);
  });
  const uniqueOffers = [...offerMap.values()];
  const uniqueEmployees = [...new Map(employees.map((e) => [e.name.toLowerCase(), e])).values()];
  const opening = extractOpeningStatus(html);
  const rating = business && business.aggregateRating ? {
    value: Number(business.aggregateRating.ratingValue),
    count: Number(business.aggregateRating.reviewCount)
  } : null;
  return {
    business: {
      name: decodeEntities((business && business.name) || "Shear Confidence"),
      description: decodeEntities((business && business.description) || ""),
      address: business && business.address ? [
        business.address.streetAddress, business.address.addressLocality,
        business.address.addressRegion, business.address.postalCode
      ].filter(Boolean).join(", ") : null,
      phone: (business && business.telephone) || null,
      rating
    },
    opening,
    hours: extractHours(html),
    openingTimes: extractOpeningTimes(records, html),
    categories: [...new Set(uniqueOffers.map((offer) => offer.category))],
    services: uniqueOffers,
    team: uniqueEmployees,
    reviewsUrl: FRESHA_URL,
    bookingUrl: FRESHA_URL + "/booking"
  };
}

async function fetchHtml(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; ShearConfidenceSite/1.0)",
      "Accept-Language": "en-US,en;q=0.9"
    },
    cf: { cacheTtl: 0, cacheEverything: false }
  });
  if (!response.ok) throw new Error("Fresha returned HTTP " + response.status);
  return response.text();
}

async function fetchStylistRating(url) {
  try {
    const html = await fetchHtml(url);
    const records = parseJsonLd(html);
    let result = null;
    walk(records, (node) => {
      if (!result && node.aggregateRating) {
        result = {
          rating: Number(node.aggregateRating.ratingValue),
          reviews: Number(String(node.aggregateRating.reviewCount).replace(/,/g, "")),
          url
        };
      }
    });
    // Fresha's current public profile pages expose the canonical rating and vote
    // count in the description even when aggregateRating is absent from JSON-LD.
    if (!result) {
      const description = html.match(/<meta\b[^>]*(?:name|property)=[\"'](?:description|og:description)[\"'][^>]*content=[\"']([^\"']+)[\"']/i);
      const text = decodeEntities(description?.[1] || "");
      const match = text.match(/Rated\s+([0-5](?:\.\d+)?)\s+from\s+([\d,]+)\s+reviews?/i);
      if (match) result = { rating: Number(match[1]), reviews: Number(match[2].replace(/,/g, "")), url };
    }
    if (!result || !Number.isFinite(result.rating) || result.rating < 0 || result.rating > 5 ||
        !Number.isInteger(result.reviews) || result.reviews < 0) return null;
    return result;
  } catch (_) { return null; }
}

async function buildPayload() {
  const html = await fetchHtml(FRESHA_URL);
  const records = parseJsonLd(html);
  if (!records.length) throw new Error("Fresha page did not contain readable structured data");
  const data = normalizeBusiness(records, html);
  if (!data.services.length) throw new Error("Fresha service catalog was not found; refusing to publish an empty catalog");
  const [dyanna, michelle] = await Promise.all([
    fetchStylistRating(STYLIST_URLS.dyanna),
    fetchStylistRating(STYLIST_URLS.michelle)
  ]);
  data.stylists = { dyanna, michelle };
  data.source = "Fresha public listing and stylist profiles";
  data.generatedAt = new Date().toISOString();
  return data;
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "https://shearconfidence.com",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
      "Vary": "Origin",
      ...extraHeaders
    }
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": "https://shearconfidence.com",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400"
    }});
    if (request.method !== "GET") return jsonResponse({ error: "Method not allowed" }, 405);
    if (url.pathname !== "/api/site-data" && url.pathname !== "/") return jsonResponse({ error: "Not found" }, 404);

    // KV is the durable, shared last-known-good snapshot for every visitor/device.
    // Cache API alone is not durable and may be evicted, so it is not the source of fallback truth.
    const snapshotStore = env.FRESHA_SNAPSHOT;
    if (!snapshotStore) return jsonResponse({ error: "Durable Fresha snapshot storage is not configured" }, 503);
    let stale = null;
    try { stale = await snapshotStore.get("site-data", "json"); } catch (_) {}
    // Seed the shared store with the currently approved design fallbacks before
    // the first Fresha request. The seed is deliberately treated as stale so
    // the Worker still attempts a live refresh immediately.
    if (!stale) {
      stale = {
        source: "Approved website fallback",
        generatedAt: "2026-12-27T00:00:00.000Z",
        business: { name: "Shear Confidence", rating: { value: 5.0, count: 719 } },
        opening: { state: "unknown", status: null },
        openingTimes: {
          Monday: "Closed",
          Tuesday: "9:00 AM - 5:30 PM",
          Wednesday: "9:00 AM - 5:00 PM",
          Thursday: "9:00 AM - 5:30 PM",
          Friday: "9:00 AM - 5:00 PM",
          Saturday: "Closed",
          Sunday: "Closed"
        },
        stylists: {
          dyanna: { rating: 5.0, reviews: 386, url: STYLIST_URLS.dyanna },
          michelle: { rating: 5.0, reviews: 336, url: STYLIST_URLS.michelle }
        }
      };
      try { await snapshotStore.put("site-data", JSON.stringify(stale)); } catch (_) {}
    }
    const age = Date.now() - Date.parse(stale.generatedAt);
    if (Number.isFinite(age) && age >= 0 && age < 5 * 60 * 1000) {
      return jsonResponse({ ...stale, cache: { state: "fresh", ageSeconds: Math.round(age / 1000) } });
    }

    try {
      const fetched = await buildPayload();
      // Replace each saved field only with a complete, validated fresh value.
      // Missing profile ratings or hours never erase the previously approved fallback.
      const validRating = (r) => r && Number.isFinite(Number(r.value)) &&
        Number(r.value) >= 0 && Number(r.value) <= 5 &&
        Number.isInteger(Number(r.count)) && Number(r.count) >= 0;
      const validStylist = (r) => r && Number.isFinite(Number(r.rating)) &&
        Number(r.rating) >= 0 && Number(r.rating) <= 5 &&
        Number.isInteger(Number(r.reviews)) && Number(r.reviews) >= 0;
      const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
      const validHours = (h) => h && days.every((day) => typeof h[day] === "string" && h[day].trim());
      const fresh = {
        ...stale,
        ...fetched,
        business: {
          ...(stale?.business || {}),
          ...(fetched.business || {}),
          name: fetched.business?.name || stale?.business?.name || "Shear Confidence",
          description: fetched.business?.description || stale?.business?.description || "",
          address: fetched.business?.address || stale?.business?.address || null,
          phone: fetched.business?.phone || stale?.business?.phone || null,
          rating: validRating(fetched.business?.rating) ? fetched.business.rating : stale?.business?.rating || null
        },
        opening: ["open", "closed"].includes(fetched.opening?.state) && fetched.opening?.status
          ? fetched.opening : stale?.opening || fetched.opening,
        hours: fetched.hours || stale?.hours || null,
        openingTimes: validHours(fetched.openingTimes) ? fetched.openingTimes : stale?.openingTimes || null,
        categories: Array.isArray(fetched.categories) && fetched.categories.length ? fetched.categories : stale?.categories || [],
        team: Array.isArray(fetched.team) && fetched.team.length ? fetched.team : stale?.team || [],
        bookingUrl: fetched.bookingUrl || stale?.bookingUrl || null,
        reviewsUrl: fetched.reviewsUrl || stale?.reviewsUrl || null,
        stylists: {
          ...(stale?.stylists || {}),
          dyanna: validStylist(fetched.stylists?.dyanna) ? fetched.stylists.dyanna : stale?.stylists?.dyanna || null,
          michelle: validStylist(fetched.stylists?.michelle) ? fetched.stylists.michelle : stale?.stylists?.michelle || null
        },
        services: Array.isArray(fetched.services) && fetched.services.length ? fetched.services : stale?.services || []
      };
      if (!fresh.services.length) throw new Error("No valid service catalog or saved catalog is available");
      // Persist the refreshed snapshot as the new site-wide fallback. KV has no
      // expiry here: it remains authoritative until a later valid refresh replaces it.
      await snapshotStore.put("site-data", JSON.stringify(fresh));
      return jsonResponse({ ...fresh, cache: { state: "refreshed", ageSeconds: 0 } });
    } catch (error) {
      if (stale) {
        return jsonResponse({ ...stale, cache: { state: "stale-fallback", error: String(error.message || error) } });
      }
      return jsonResponse({ error: "Fresha data is temporarily unavailable", detail: String(error.message || error) }, 502);
    }
  }
};
