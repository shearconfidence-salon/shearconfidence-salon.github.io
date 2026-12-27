/* Display the current opening-status label scraped from the public Fresha venue page. */
(() => {
  const script = document.currentScript;
  if (!script) return;
  const feedUrl = new URL("data/business-status.json", script.src);
  const nodes = [...document.querySelectorAll("[data-business-status]")];
  if (!nodes.length) return;

  const showUnavailable = () => {
    nodes.forEach((node) => {
      const text = node.querySelector("[data-business-status-text]");
      if (text) text.textContent = "Status unavailable";
      node.dataset.status = "unavailable";
      node.title = "Opening status could not be verified from Fresha.";
    });
  };

  fetch(feedUrl, { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error("Fresha status feed unavailable");
      return response.json();
    })
    .then((feed) => {
      const updatedAt = Date.parse(feed.updated_at || "");
      const age = Date.now() - updatedAt;
      if (!Number.isFinite(updatedAt) || age < -5 * 60 * 1000 || age > 45 * 60 * 1000) {
        throw new Error("Fresha status feed is stale");
      }
      if (typeof feed.status !== "string" || !feed.status.trim()) {
        throw new Error("Fresha status is missing");
      }
      nodes.forEach((node) => {
        const text = node.querySelector("[data-business-status-text]");
        if (text) text.textContent = feed.status;
        node.dataset.status = ["open", "closed"].includes(feed.state) ? feed.state : "unavailable";
        node.title = "Live status from Fresha · Updated " + new Date(updatedAt).toLocaleString();
      });
    })
    .catch(showUnavailable);
})();
