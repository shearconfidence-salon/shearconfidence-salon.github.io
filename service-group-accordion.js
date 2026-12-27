/* Keep the Men’s and Women’s service groups mutually exclusive. */
document.addEventListener("click", (event) => {
  const summary = event.target.closest("summary");
  if (!summary) return;

  const group = summary.parentElement;
  if (!group.matches('details.service-group[name="haircut-service-groups"]') || group.open) return;

  const parent = group.parentElement;
  parent.querySelectorAll(':scope > details.service-group[name="haircut-service-groups"]').forEach((otherGroup) => {
    if (otherGroup !== group) otherGroup.open = false;
  });
});
