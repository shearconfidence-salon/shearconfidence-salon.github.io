/* Tap a stylist card to expand it: larger photo, booking button and recent reviews.
   Reviews are a saved copy of 5-star reviews from the salon's public Fresha page (read December 28, 2026). */
(() => {
  const REVIEWS = {
    dyanna: [
      ["Katarina V", "Perm", "DyAnna always does a superb job and she's fun to talk with! Thank you"],
      ["Nancy C", "Women's Haircut", "Everything was GREAT!"]
    ],
    michelle: [
      ["Charity B", "Brow", "Michelle is amazing at shaping my very difficult eyebrows. She nails it every time! Very friendly and kind."],
      ["Jesse P", "Men's Haircut", "Michelle is fantastic and she has my haircut records.."],
      ["John K", "Men's Haircut", "always a great experience"]
    ]
  };
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  document.querySelectorAll(".team-card, .team-piece").forEach((link) => {
    const key = /dyanna/i.test(link.href) ? "dyanna" : "michelle";
    const name = key === "dyanna" ? "DyAnna" : "Michelle";
    const card = make("div", link.className + " team-expand");
    card.append(...link.childNodes);

    const toggle = make("button", "team-toggle", "Show more");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", "false");
    const extra = make("div", "team-extra");
    extra.hidden = true;
    const book = make("a", "team-book", "Book with " + name);
    book.href = link.href;
    const strip = make("div", "team-reviews");
    strip.tabIndex = 0;
    strip.setAttribute("aria-label", "Recent 5 star reviews for " + name + ", swipe for more");
    REVIEWS[key].forEach(([who, service, text]) => {
      const item = make("figure", "team-review");
      item.append(make("span", "team-review-stars", "★★★★★"), make("blockquote", "", text), make("figcaption", "", who + " · " + service));
      strip.append(item);
    });
    extra.append(book, strip);
    card.append(toggle, extra);

    card.addEventListener("click", (event) => {
      if (event.target.closest(".team-extra")) return;
      const open = card.classList.toggle("is-open");
      extra.hidden = !open;
      toggle.textContent = open ? "Show less" : "Show more";
      toggle.setAttribute("aria-expanded", String(open));
    });
    link.replaceWith(card);
  });
})();
