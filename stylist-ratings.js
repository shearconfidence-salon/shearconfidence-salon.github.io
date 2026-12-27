/* Load the latest published ratings captured from each stylist public Fresha profile. */
(() => {
  const scriptUrl = document.currentScript && document.currentScript.src;
  if (!scriptUrl) return;
  const dataUrl = new URL("data/stylist-ratings.json", scriptUrl);
  document.querySelectorAll("[data-stylist-rating]").forEach((node) => {
    const value = node.querySelector("[data-rating-value]");
    if (value) value.textContent = "Rating unavailable";
  });
  fetch(dataUrl, { cache: "no-store" })
    .then((response) => { if (!response.ok) throw new Error("Ratings feed unavailable"); return response.json(); })
    .then((feed) => {
      const updatedAt = Date.parse(feed.updated_at || "");
      if (!Number.isFinite(updatedAt) || Date.now() - updatedAt > 24 * 60 * 60 * 1000) throw new Error("Ratings feed is stale");
      document.querySelectorAll("[data-stylist-rating]").forEach((node) => {
        const record = feed.stylists && feed.stylists[node.dataset.stylistRating];
        if (!record || !Number.isFinite(Number(record.rating)) || !Number.isFinite(Number(record.reviews))) {
          const value = node.querySelector("[data-rating-value]");
          const stars = node.querySelector("[data-rating-stars]");
          if (value) value.textContent = "Rating unavailable";
          if (stars) stars.hidden = true;
          return;
        }
        const rating = Number(record.rating).toFixed(1);
        const count = Number(record.reviews);
        const value = node.querySelector("[data-rating-value]");
        const countNode = node.querySelector("[data-rating-count]");
        const stars = node.querySelector("[data-rating-stars]");
        if (value) value.textContent = rating;
        if (countNode) countNode.textContent = "(" + count.toLocaleString() + " reviews)";
        if (stars) {
          const whole = Math.floor(Number(record.rating));
          const half = Number(record.rating) - whole >= 0.5 ? 1 : 0;
          stars.textContent = "★".repeat(whole) + (half ? "⯪" : "") + "☆".repeat(5 - whole - half);
        }
        node.setAttribute("aria-label", rating + " out of 5 stars, " + count + " reviews");
        if (feed.updated_at) node.title = "Source: Fresha · Updated " + new Date(feed.updated_at).toLocaleString();
        node.dataset.ratingLoaded = "true";
      });
    })
    .catch(() => {
      document.querySelectorAll("[data-stylist-rating]").forEach((node) => {
        const value = node.querySelector("[data-rating-value]");
        const stars = node.querySelector("[data-rating-stars]");
        const count = node.querySelector("[data-rating-count]");
        if (value) value.textContent = "Rating unavailable";
        if (stars) stars.hidden = true;
        if (count) count.textContent = "";
      });
    });
})();
