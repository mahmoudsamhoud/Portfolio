/* Shared interaction rhythm: deliberate movement, readable content, accessible controls. */
(() => {
  "use strict";

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const easing = "cubic-bezier(.22,1,.36,1)";
  const cards = [...document.querySelectorAll(".portfolio-item")];
  const filters = [...document.querySelectorAll(".portfolio-filters [data-filter]")];
  const words = [...document.querySelectorAll(".tagline-reveal .reveal-word")];
  const wordTimers = new Set();
  let paused = reducedMotion.matches;
  let wordObserver;

  function showWord(word) {
    word.classList.remove("is-word-pending");
    word.classList.add("is-word-visible");
    word.style.opacity = "1";
  }

  function applyMotionPreference() {
    paused = reducedMotion.matches;
    root.dataset.motion = paused ? "paused" : "running";
    if (!paused) return;
    wordTimers.forEach(timer => window.clearTimeout(timer));
    wordTimers.clear();
    wordObserver?.disconnect();
    document.querySelectorAll(".is-pending").forEach(element => element.classList.remove("is-pending"));
    document.getAnimations().forEach(animation => animation.cancel());
    words.forEach(word => {
      word.style.transition = "none";
      showWord(word);
    });
  }

  reducedMotion.addEventListener("change", applyMotionPreference);
  applyMotionPreference();

  // Keep source order and keyboard focus intact when changing project categories.
  filters.forEach(filter => {
    filter.setAttribute("aria-pressed", String(filter.classList.contains("filter-active")));
    filter.addEventListener("click", () => {
      const previousPositions = new Map(cards.filter(card => !card.hidden).map(card => [card, card.getBoundingClientRect()]));
      filters.forEach(item => {
        const selected = item === filter;
        item.classList.toggle("filter-active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      cards.forEach(card => {
        card.getAnimations().forEach(animation => animation.cancel());
        card.hidden = filter.dataset.filter !== "*" && !card.matches(filter.dataset.filter);
        card.classList.remove("is-pending");
      });
      const visibleCards = cards.filter(card => !card.hidden);
      const count = document.querySelector(".work-count");
      if (count) count.textContent = `${visibleCards.length} ${visibleCards.length === 1 ? "project" : "projects"}`;
      if (paused) return;

      visibleCards.forEach((card, index) => {
        const current = card.getBoundingClientRect();
        const previous = previousPositions.get(card);
        const start = previous
          ? { transform: `translate(${previous.left - current.left}px, ${previous.top - current.top}px)`, opacity: .65 }
          : { transform: "translateY(24px)", opacity: 0 };
        card.animate([start, { transform: "none", opacity: 1 }], {
          duration: 500,
          delay: Math.min(index * 60, 240),
          easing,
        });
      });
    });
  });

  // Content is visible by default, including when IntersectionObserver is unavailable.
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove("is-pending");
        sectionObserver.unobserve(entry.target);
      });
    }, { threshold: .06, rootMargin: "0px 0px 24px 0px" });

    document.querySelectorAll(".section-title, .portfolio-item, .skills-column, .resume-item, .about .content, .contact .php-email-form, .approach-step").forEach((element, index) => {
      element.classList.add("reveal");
      element.style.transitionDelay = `${(index % 2) * 60}ms`;
      if (!paused && element.getBoundingClientRect().top > window.innerHeight) element.classList.add("is-pending");
      sectionObserver.observe(element);
    });

    // Each word has its own trigger. Words sharing a line reveal in reading order.
    wordObserver = new IntersectionObserver(entries => {
      const entering = entries.filter(entry => entry.isIntersecting)
        .sort((a, b) => words.indexOf(a.target) - words.indexOf(b.target));
      entering.forEach((entry, index) => {
        wordObserver.unobserve(entry.target);
        if (paused) return showWord(entry.target);
        const timer = window.setTimeout(() => {
          wordTimers.delete(timer);
          showWord(entry.target);
        }, Math.min(index * 60, 400));
        wordTimers.add(timer);
      });
    }, { threshold: .5, rootMargin: `0px 0px -${Math.round(window.innerHeight * .3)}px 0px` });

    words.forEach(word => {
      if (paused || word.getBoundingClientRect().top < window.innerHeight * .7) return showWord(word);
      word.style.transition = `opacity 500ms ${easing}`;
      word.style.opacity = ".3";
      word.classList.add("is-word-pending");
      wordObserver.observe(word);
    });
  } else {
    words.forEach(showWord);
  }

  // The full height mobile menu owns keyboard focus only while it is visible.
  const header = document.querySelector(".portfolio-header");
  const menuButton = header?.querySelector(".header-toggle");
  const navigation = header?.querySelector(".navmenu");
  if (!header || !menuButton || !navigation) return;

  let menuOpen = false;
  let previousOverflow = "";
  const mobileMenuVisible = () => getComputedStyle(menuButton).display !== "none";

  function syncMenu() {
    if (!mobileMenuVisible() && header.classList.contains("header-show")) header.classList.remove("header-show");
    const nextOpen = header.classList.contains("header-show") && mobileMenuVisible();
    menuButton.setAttribute("aria-expanded", String(nextOpen));
    menuButton.setAttribute("aria-label", nextOpen ? "Close navigation" : "Open navigation");
    if (nextOpen === menuOpen) return;
    menuOpen = nextOpen;
    if (menuOpen) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      navigation.querySelector("a[href]")?.focus({ preventScroll: true });
      if (!paused) {
        navigation.querySelectorAll("a[href]").forEach((link, index) => link.animate([
          { opacity: 0, transform: "translateY(24px)" },
          { opacity: 1, transform: "none" },
        ], { duration: 500, delay: Math.min(index * 60, 400), easing, fill: "backwards" }));
      }
    } else {
      document.body.style.overflow = previousOverflow;
      if (navigation.contains(document.activeElement)) menuButton.focus({ preventScroll: true });
    }
  }

  new MutationObserver(syncMenu).observe(header, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", syncMenu, { passive: true });
  syncMenu();

  document.addEventListener("keydown", event => {
    if (!menuOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      menuButton.click();
      menuButton.focus({ preventScroll: true });
    } else if (event.key === "Tab") {
      const items = [...header.querySelectorAll("a[href], button:not([disabled])")]
        .filter(element => element.getClientRects().length > 0);
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !header.contains(document.activeElement))) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !header.contains(document.activeElement))) {
        event.preventDefault();
        first?.focus();
      }
    }
  });
})();
