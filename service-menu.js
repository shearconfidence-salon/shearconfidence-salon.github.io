/* Progressive enhancement for the nested service choices on the puzzle cards. */
document.addEventListener("click", (event) => {
  const nextButton = event.target.closest("[data-next]");
  const backButton = event.target.closest("[data-back]");
  if (!nextButton && !backButton) return;

  const menu = event.target.closest("[data-service-menu]");
  if (!menu) return;

  event.preventDefault();
  const targetStep = nextButton ? nextButton.dataset.next : backButton.dataset.back;
  const steps = menu.querySelectorAll(".choice-step");
  steps.forEach((step) => {
    step.hidden = step.dataset.step !== targetStep;
  });
  const target = menu.querySelector(`.choice-step[data-step="${targetStep}"]`);
  if (target) {
    const focusTarget = target.querySelector("button, a");
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }
});

document.querySelectorAll("[data-service-menu]").forEach((menu) => {
  menu.addEventListener("toggle", () => {
    if (!menu.open) {
      menu.querySelectorAll(".choice-step").forEach((step) => {
        step.hidden = step.dataset.step !== "start";
      });
    }
  });
});
