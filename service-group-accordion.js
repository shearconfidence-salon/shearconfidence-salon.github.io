/* Keep the three main service cards mutually exclusive, and keep nested
   service groups mutually exclusive within their own card. */
document.addEventListener("click", (event) => {
  const summary = event.target.closest("summary");
  if (!summary) return;

  const accordion = summary.parentElement;
  if (!(accordion instanceof HTMLDetailsElement) || accordion.open) return;

  // Parent level: Haircuts, Nails & Waxing, and Tanning.
  if (accordion.matches("details.puzzle-menu")) {
    const menu = accordion.closest(".service-menus");
    if (!menu) return;

    menu.querySelectorAll(":scope > details.puzzle-menu").forEach((other) => {
      if (other !== accordion) other.open = false;
    });
    return;
  }

  // Nested level: e.g. Men's/Women's/Children's or Nail services/Waxing.
  if (!accordion.matches("details.service-group[name]")) return;

  const groupName = accordion.getAttribute("name");
  const parent = accordion.parentElement;
  parent.querySelectorAll(":scope > details.service-group[name]").forEach((other) => {
    if (other !== accordion && other.getAttribute("name") === groupName) {
      other.open = false;
    }
  });
});
