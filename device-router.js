/* Route phones to the dedicated app-style experience. Tablets, computers and TVs use the full site. */
(() => {
  const params = new URLSearchParams(location.search);
  const forced = params.get("view");
  if (forced === "desktop" || forced === "mobile") {
    try { sessionStorage.setItem("sc-view", forced); } catch (_) {}
  }
  let preference = forced;
  try { preference = preference || sessionStorage.getItem("sc-view"); } catch (_) {}
  if (preference === "desktop" || preference === "mobile") {
    if (preference === "mobile" && !location.pathname.startsWith("/mobile/")) location.replace("/mobile/");
    if (preference === "desktop" && location.pathname.startsWith("/mobile/")) location.replace("/?view=desktop");
    return;
  }
  const ua = navigator.userAgent || "";
  const mobile = navigator.userAgentData && typeof navigator.userAgentData.mobile === "boolean"
    ? navigator.userAgentData.mobile
    : /iPhone|iPod|Android.*Mobile|Windows Phone|Mobile.*Safari/i.test(ua);
  const onMobilePage = location.pathname.startsWith("/mobile/");
  if (mobile && !onMobilePage) location.replace("/mobile/");
  if (!mobile && onMobilePage) location.replace("/");
})();