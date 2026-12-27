/* Keep sibling service groups mutually exclusive within each puzzle card. */
document.addEventListener("click", (event) => {
  const summary = event.target.closest("summary");
  if (!summary) return;

  const group = summary.parentElement;
  if (!(group instanceof HTMLDetailsElement) || !group.matches("details.service-group[name]") || group.open) return;

  const groupName = group.getAttribute("name");
  const parent = group.parentElement;
  parent.querySelectorAll(":scope > details.service-group[name]").forEach((otherGroup) => {
    if (otherGroup !== group && otherGroup.getAttribute("name") === groupName) {
      otherGroup.open = false;
    }
  });
});
