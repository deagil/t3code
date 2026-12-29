(() => {
  const rgb = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+%?))?\s*\)$/i;
  const hex = /^#[\da-f]{6}$/i;
  const channel = (raw) =>
    Math.max(0, Math.min(255, Number(raw)))
      .toString(16)
      .padStart(2, "0");
  const normalize = (value) => {
    if (typeof value !== "string") return "";
    const trimmed = value.trim();
    if (hex.test(trimmed)) return trimmed.toLowerCase();
    const match = rgb.exec(trimmed);
    if (!match) return "";
    const alpha =
      match[4] === undefined
        ? 1
        : match[4].endsWith("%")
          ? Number(match[4].slice(0, -1)) / 100
          : Number(match[4]);
    if (!Number.isFinite(alpha) || alpha < 0.5) return "";
    return `#${channel(match[1])}${channel(match[2])}${channel(match[3])}`;
  };
  const toHex = (value) => {
    const direct = normalize(value);
    if (direct) return direct;
    if (!value) return "";
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = "#000000";
      context.fillStyle = value;
      const filled = normalize(context.fillStyle);
      if (filled) return filled;
    }
    const probe = document.createElement("div");
    probe.style.color = value;
    if (!probe.style.color) return "";
    probe.style.display = "none";
    document.documentElement.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return normalize(computed);
  };
  const opaque = (value) => {
    if (!value) return "";
    const trimmed = value.trim();
    if (
      !trimmed ||
      trimmed === "transparent" ||
      trimmed === "rgba(0, 0, 0, 0)" ||
      trimmed === "rgba(0 0 0 / 0)"
    )
      return "";
    const match = rgb.exec(trimmed);
    if (match && match[4] !== undefined) {
      const alpha = match[4].endsWith("%") ? Number(match[4].slice(0, -1)) / 100 : Number(match[4]);
      if (!Number.isFinite(alpha) || alpha < 0.5) return "";
    }
    return trimmed;
  };
  const themeColor = () => {
    const metas = document.querySelectorAll('meta[name="theme-color"]');
    let fallback = "";
    for (const meta of metas) {
      const content = meta.getAttribute("content");
      if (!content) continue;
      const media = meta.getAttribute("media");
      if (media && media !== "all") {
        try {
          if (!matchMedia(media).matches) continue;
        } catch {
          continue;
        }
      }
      const color = toHex(content);
      if (!color) continue;
      if (!media || media === "all") return color;
      fallback = color;
    }
    return fallback;
  };
  const backgroundOf = (element) => {
    let current = element;
    while (current) {
      const color = opaque(getComputedStyle(current).backgroundColor);
      if (color) return color;
      current = current.parentElement;
    }
    return "";
  };
  const backgroundAt = (x, y) => {
    if (typeof document.elementsFromPoint === "function") {
      for (const element of document.elementsFromPoint(x, y)) {
        const color = opaque(getComputedStyle(element).backgroundColor);
        if (color) return color;
      }
    }
    return backgroundOf(document.elementFromPoint(x, y));
  };
  const sample = () => {
    const theme = themeColor();
    if (theme) return theme;
    const x = Math.max(0, Math.floor(innerWidth / 2));
    return toHex(
      backgroundAt(x, 1) || backgroundOf(document.body) || backgroundOf(document.documentElement),
    );
  };
  let last = sample();
  let frame = 0;
  const report = () => {
    frame = 0;
    const next = sample();
    if (next === last) return;
    last = next;
    __binding__(next);
  };
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(report);
  };
  new MutationObserver(schedule).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["content", "media", "name", "style", "class"],
  });
  addEventListener("scroll", schedule, { passive: true, capture: true });
  addEventListener("resize", schedule);
  __binding__(last);
})();
