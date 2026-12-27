/* Fresha is the live source of truth for the service catalog, business status and ratings. */
(() => {
  const API_URL = window.SHEAR_CONFIDENCE_API_URL || "https://api.shearconfidence.com/api/site-data";
  const serviceRoot = document.querySelector("[data-fresha-services]");
  const statusNodes = document.querySelectorAll("[data-business-status]");
  const freshaLink = "https://www.fresha.com/a/shear-confidence-fayette-106-east-7th-street-vtdhahzx";

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);

  function durationLabel(value) {
    if (!value) return "";
    if (typeof value === "number") return value + " min";
    const match = String(value).match(/^PT(?:(\d+)H)?(?:(\d+)M)?$/i);
    if (!match) return String(value);
    const hours = Number(match[1] || 0), minutes = Number(match[2] || 0);
    return [hours ? hours + (hours === 1 ? " hr" : " hrs") : "", minutes ? minutes + " min" : ""].filter(Boolean).join(" ");
  }

  function priceLabel(service) {
    if (!Number.isFinite(Number(service.price))) return "";
    return new Intl.NumberFormat("en-US", { style: "currency", currency: service.currency || "USD" }).format(Number(service.price));
  }

  function groupFor(category) {
    const name = String(category || "").toLowerCase();
    if (/nail|wax/.test(name)) return "Nails & waxing";
    if (/tann/.test(name)) return "Tanning";
    if (/hair|color|men.?s services|women.?s services|children/.test(name)) return "Haircuts, styling & color";
    return "More services";
  }

  function renderServices(data) {
    if (!serviceRoot || !Array.isArray(data.services) || !data.services.length) return;
    const categories = new Map();
    data.services.filter((s) => s.available !== false).forEach((service) => {
      const category = service.category || "Other services";
      if (!categories.has(category)) categories.set(category, []);
      categories.get(category).push(service);
    });
    const topGroups = [
      { title: "Haircuts, styling & color", description: "Haircuts, styling, perms, and color services.", tone: "pink", icon: "01", categories: [] },
      { title: "Nails & waxing", description: "Nail care and waxing services.", tone: "green", icon: "02", categories: [] },
      { title: "Tanning", description: "Tanning services and packages.", tone: "lilac", icon: "03", categories: [] },
      { title: "More services", description: "Additional services listed by the salon on Fresha.", tone: "pink", icon: "04", categories: [] }
    ];
    for (const category of categories.keys()) {
      const target = topGroups.find((group) => group.title === groupFor(category)) || topGroups[3];
      target.categories.push(category);
    }
    const visibleGroups = topGroups.filter((group) => group.categories.length);
    serviceRoot.innerHTML = visibleGroups.map((group) => {
      const groups = group.categories.map((category) => {
        const services = categories.get(category) || [];
        return `<details class="service-group" name="fresha-${escapeHtml(group.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"))}">
          <summary>${escapeHtml(category)}<span class="accordion-chevron" aria-hidden="true">⌄</span></summary>
          <div class="service-group-content">${services.map((service) => {
            const meta = [priceLabel(service), durationLabel(service.duration)].filter(Boolean).join(" · ");
            return `<details class="service-accordion">
              <summary><span>${escapeHtml(service.name)}</span><small>${escapeHtml(meta)} <span class="accordion-chevron" aria-hidden="true">⌄</span></small></summary>
              <div class="service-detail">${service.description ? `<p>${escapeHtml(service.description)}</p>` : ""}
                <a href="${escapeHtml(service.bookingUrl)}" target="_blank" rel="noopener">Book this service on Fresha ↗</a>
              </div>
            </details>`;
          }).join("")}</div>
        </details>`;
      }).join("");
      const isMobile = !!serviceRoot.closest(".service-list");
      return `<details class="${isMobile ? "service-card" : "piece service-piece"} puzzle-menu">
        <summary>${isMobile
          ? `<span class="service-icon ${group.tone}"><i class="bi ${group.tone === "green" ? "bi-hand-sparkles" : group.tone === "lilac" ? "bi-sun" : "bi-scissors"}"></i></span><div><h3>${escapeHtml(group.title)}</h3><p>${escapeHtml(group.description)}</p><small>Explore services</small></div><i class="bi bi-chevron-down menu-chevron"></i>`
          : `<span>${group.icon}</span><h3>${escapeHtml(group.title)}</h3><p>${escapeHtml(group.description)}</p><small>Explore services <span aria-hidden="true">⌄</span></small>`}
        </summary><div class="service-panel">${groups}</div></details>`;
    }).join("");
    const link = document.createElement("a");
    link.className = document.documentElement.classList.contains("mobile-site") ? "wide-link" : "text-link";
    link.href = data.bookingUrl || freshaLink + "/booking";
    link.textContent = "See availability and book on Fresha ↗";
    serviceRoot.append(link);
  }

  function updateBusiness(data) {
    const rating = data.business?.rating;
    document.querySelectorAll("[data-business-rating]").forEach((node) => {
      const count = node.querySelector("[data-business-rating-count]");
      const validRating = rating &&
        Number.isFinite(Number(rating.value)) && Number(rating.value) >= 0 && Number(rating.value) <= 5 &&
        Number.isFinite(Number(rating.count)) && Number(rating.count) >= 0;
      // Preserve the last-known rating/count markup whenever fresh Fresha data is unavailable.
      if (validRating && count) count.textContent = "(" + Number(rating.count).toLocaleString() + ")";
      if (validRating) node.setAttribute("aria-label", Number(rating.value).toFixed(1) + " out of 5 stars, " + Number(rating.count).toLocaleString() + " reviews on Fresha");
    });
    document.querySelectorAll("[data-business-address]").forEach((node) => {
      if (data.business?.address) {
        node.textContent = data.business.address;
        node.href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(data.business.address);
      }
    });
    document.querySelectorAll("[data-business-hours]").forEach((node) => {
      node.textContent = data.hours ? "Hours: " + data.hours : "";
      node.hidden = !data.hours;
    });
    const team = Array.isArray(data.team) ? data.team : [];
    document.querySelectorAll("[data-stylist-name]").forEach((node) => {
      const key = node.dataset.stylistName;
      const match = team.find((person) => person.name.toLowerCase().includes(key));
      if (match) node.textContent = match.name;
    });
  }

  function updateOpeningTimes(data) {
    const root = document.querySelector("[data-opening-times]");
    const schedule = data.openingTimes;
    if (!root || !schedule || typeof schedule !== "object") return;
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    if (!days.every((day) => typeof schedule[day] === "string" && schedule[day].trim())) return;
    root.querySelectorAll("[data-opening-day]").forEach((row) => {
      const day = row.dataset.openingDay;
      const value = schedule[day];
      const time = row.querySelector("[data-opening-time]");
      if (time && value) time.textContent = value;
    });
    root.dataset.source = "fresha";
    root.title = "Opening times synced from Fresha · Retrieved " + new Date(data.generatedAt).toLocaleString();
    const note = root.parentElement.querySelector(".opening-times-note");
    if (note) note.textContent = "Opening times synced from Fresha.";
  }

  function updateStatus(data) {
    const state = data.opening?.state;
    const status = data.opening?.status;
    // Keep the last-known Closed label if Fresha cannot provide a valid current state.
    if (!["open", "closed"].includes(state) || typeof status !== "string" || !status.trim()) return;
    statusNodes.forEach((node) => {
      const text = node.querySelector("[data-business-status-text]");
      if (text) text.textContent = state === "open" ? "Open" : "Closed";
      node.dataset.status = state;
      node.title = "Source: Fresha · Retrieved " + new Date(data.generatedAt).toLocaleString();
    });
  }

  function updateRatings(data) {
    document.querySelectorAll("[data-stylist-rating]").forEach((node) => {
      const record = data.stylists?.[node.dataset.stylistRating];
      const value = node.querySelector("[data-rating-value]");
      const count = node.querySelector("[data-rating-count]");
      const stars = node.querySelector("[data-rating-stars]");
      if (!record || !Number.isFinite(Number(record.rating)) || !Number.isFinite(Number(record.reviews))) {
        if (value) value.textContent = "Rating unavailable";
        if (stars) stars.hidden = true;
        if (count) count.textContent = "";
        return;
      }
      const rating = Number(record.rating);
      const whole = Math.floor(rating);
      const half = rating - whole >= .5 ? 1 : 0;
      if (value) value.textContent = rating.toFixed(1);
      if (count) count.textContent = "(" + Number(record.reviews).toLocaleString() + " reviews)";
      if (stars) {
        stars.hidden = false;
        stars.textContent = "★".repeat(whole) + (half ? "⯪" : "") + "☆".repeat(5 - whole - half);
      }
      node.title = "Source: Fresha · Retrieved " + new Date(data.generatedAt).toLocaleString();
    });
  }

  async function load() {
    try {
      const response = await fetch(API_URL, { cache: "no-store", headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Fresha data service returned HTTP " + response.status);
      const data = await response.json();
      if (!Array.isArray(data.services) || !data.generatedAt) throw new Error("Fresha data response was incomplete");
      renderServices(data);
      updateBusiness(data);
      updateOpeningTimes(data);
      updateStatus(data);
      updateRatings(data);
      document.documentElement.dataset.freshaData = data.cache?.state || "live";
      const priorNote = document.querySelector(".fresha-data-note");
      if (priorNote) priorNote.remove();
      if (data.cache?.state === "stale-fallback" && serviceRoot) {
        const note = document.createElement("p");
        note.className = "fresha-data-note";
        note.textContent = "Fresha could not be refreshed just now. Showing the last successfully retrieved service information.";
        serviceRoot.insertAdjacentElement("afterend", note);
      }
      document.querySelectorAll("[data-fresha-updated]").forEach((node) => {
        node.textContent = "Fresha data updated " + new Date(data.generatedAt).toLocaleTimeString();
      });
    } catch (error) {
      document.documentElement.dataset.freshaData = "unavailable";
      if (serviceRoot) {
        const note = document.createElement("p");
        note.className = "fresha-data-note";
        note.textContent = "Live Fresha services are temporarily unavailable. Please use the Fresha booking page to view current services and prices.";
        serviceRoot.insertAdjacentElement("afterend", note);
      }
      console.warn("Unable to load live Fresha data:", error);
    }
  }

  load();
})();
