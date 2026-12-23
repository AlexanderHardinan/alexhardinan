"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Pause,
  Play,
  Contrast,
  MoveHorizontal,
  Menu,
  X,
} from "lucide-react";
import styles from "./CinematicUniverse.module.css";

const roles = [
  ["Hi, Welcome to Chef Alex's Profile.", "A professional universe in motion."],
  [
    "Let Me Walk You Through About Him.",
    "Discover the identities behind the work.",
  ],
  ["Multi-Brand Executive Chef", "The Art and Science of Culinary Excellence."],
  ["Full-Stack Developer", "Architecting the Digital Future."],
  [
    "Founder of GSupport",
    "One G. Endless Possibilities.",
    "",
    "",
    "",
    "GSupport",
    "https://gsupport.space/g-logo.png?v=20260526",
  ],
  [
    "Founder of Track Me Solutions",
    "Innovation Through Connected Technology.",
    "",
    "",
    "",
    "Track Me Solutions",
    "/universe-track.webp",
  ],
  [
    "President of Gastronomist International",
    "Connecting Culinary Excellence Worldwide.",
    "",
    "",
    "",
    "Gastronomist International",
    "/universe-gastronomist.png",
  ],
  [
    "His Culinary Journey Across the World",
    "Experience. Discovery. Global Perspective.",
  ],
  ["Alexander Hardinan", "Chef. Developer. Entrepreneur. Innovator."],
  ["Discover More About Him", "Explore the professional universe."],
];
const places = [
  "Philippines",
  "Thailand",
  "Singapore",
  "Malaysia",
  "Europe",
  "Saudi Arabia",
  "France",
];
const actions = [
  ["Explore My Work", "#gallery"],
  ["Discover My Ventures", "#about"],
  ["Connect With Me", "https://gsupport.space/@alex?v=20260526"],
];
const last = roles.length - 1;
const clamp = (n: number) => Math.max(0, Math.min(last, n));
const chapters = [
  ["Hi, welcome to", "Chef Alex’s", "Profile.", "Welcome"],
  ["Let me walk you through", "Alex’s", "world.", "Overview"],
  ["Culinary direction", "Multi-Brand", "Executive Chef", "Executive Chef"],
  ["Technology", "Full-Stack", "Developer", "Development"],
  ["Founder of", "GSupport", "", "GSupport"],
  ["Founder of", "Track Me", "Solutions", "Track Me Solutions"],
  [
    "President of",
    "Gastronomist",
    "International",
    "Gastronomist International",
  ],
  ["His culinary journey", "Across", "the world.", "Culinary journey"],
  ["The complete profile", "Alexander", "Hardinan", "Alexander Hardinan"],
  ["Explore his work", "Discover more", "about him.", "Discover more"],
];

function Links() {
  return (
    <div className={styles.links}>
      {actions.map(([title, href]) => (
        <a href={href} key={href}>
          {title}
          <ArrowUpRight size={13} />
        </a>
      ))}
    </div>
  );
}
function Brand({ role }: { role: string[] }) {
  const [missing, setMissing] = useState(false);
  return role[6] &&
    !missing &&
    (typeof location === "undefined" || location.protocol !== "file:") ? (
    <img
      className={styles.logo}
      src={role[6]}
      alt={role[5]}
      onError={() => setMissing(true)}
    />
  ) : null;
}

export default function CinematicUniverse() {
  const root = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null),
    host = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0),
    [failed, setFailed] = useState(false),
    [clear, setClear] = useState(false),
    [paused, setPaused] = useState(false);
  const [stop, setStop] = useState(0);
  const [menu, setMenu] = useState(false),
    [near, setNear] = useState(false);
  const input = useRef({
    x: 0,
    y: 0,
    drag: 0,
    zoom: 0,
    hover: 0,
    id: -1,
    start: 0,
    orig: 0,
    moved: false,
  });
  const opener = useRef<HTMLButtonElement>(null);
  const overlay = useRef<HTMLDialogElement>(null);
  const seek = useRef<(i: number) => void>(() => {}),
    refresh = useRef<() => void>(() => {}),
    freeze = useRef(false),
    glass = useRef(false);
  const role = roles[active],
    chapter = chapters[active];
  const pointer = (e: PointerEvent<HTMLButtonElement>) => {
    if (!e.isPrimary) return;
    const a = input.current,
      r = e.currentTarget.getBoundingClientRect();
    if (a.id === e.pointerId) {
      const dx = e.clientX - a.start;
      if (Math.abs(dx) > 5) a.moved = true;
      if (a.moved) a.drag = a.orig + (dx * 4) / r.width;
    } else if (e.pointerType !== "touch") {
      a.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      a.y = 1 - ((e.clientY - r.top) / r.height) * 2;
      a.hover = Math.max(0, 1 - Math.hypot(a.x, a.y));
    }
    refresh.current();
  };
  const exit = () => {
    const a = input.current;
    a.x = a.y = a.hover = 0;
    a.id = -1;
    refresh.current();
  };
  const closeMenu = () => {
    overlay.current?.close();
    setMenu(false);
    opener.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    const el = host.current,
      section = root.current,
      frame = stage.current;
    if (!el || !section || !frame || failed) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let engine: ReturnType<typeof import("./HologramEngine").start> | undefined;
    let priorProgress = -1;
    let alive = true,
      onscreen = true,
      id = 0,
      y = 0,
      current = -1,
      oldStop = -1,
      then = 0,
      age = 0,
      inset = 0;
    const motion = () => {
      priorProgress = -1;
      freeze.current = reduce.matches;
      setPaused(reduce.matches);
      request();
    };
    const fail = () => {
      if (alive) setFailed(true);
    };
    const smoothed = { x: 0, y: 0, drag: 0, zoom: 0, hover: 0 };
    const fields = ["x", "y", "drag", "zoom", "hover"] as const;
    // Measure on both paths. A touch can land after a viewport change but
    // before its ResizeObserver callback, especially during phone rotation.
    const travel = () => Math.max(1, section.offsetHeight - frame.offsetHeight);
    const syncHeader = () => {
      // Header.tsx can override the fixed header with a normal-flow header.
      const header = document.querySelector<HTMLElement>(".site-header");
      const fixed =
        header &&
        ["fixed", "sticky"].includes(getComputedStyle(header).position);
      inset = fixed ? Math.ceil(header.getBoundingClientRect().height) : 0;
      section.style.setProperty("--offset", inset + "px");
      const main = section.parentElement;
      const space = main
        ? parseFloat(getComputedStyle(main).paddingTop) || 0
        : 0;
      section.style.marginTop = inset - space + "px";
    };
    const resize = () => {
      syncHeader();
      engine?.resize();
      request();
    };
    function request() {
      if (alive && !id && onscreen && !document.hidden)
        id = requestAnimationFrame(render);
    }
    function render(ms: number) {
      id = 0;
      if (!alive || !onscreen || document.hidden) return;
      y = section!.getBoundingClientRect().top;
      const p = clamp(((inset - y) * last) / travel());
      const index = Math.round(p);
      if (index !== current) {
        current = index;
        setActive(index);
        input.current.zoom = input.current.drag = 0;
        smoothed.zoom = smoothed.drag = 0;
        input.current.id = -1;
        setNear(false);
      }
      const place = Math.max(0, Math.min(6, Math.round(3 + (p - 7) * 14)));
      if (index === 7 && oldStop !== place) {
        oldStop = place;
        setStop(place);
      }
      const amount = reduce.matches
        ? 1
        : 1 - 0.82 * Math.pow(2 * Math.abs(p - index), 4);
      if (priorProgress !== p) {
        frame!.style.setProperty("--reveal", String(amount));
        frame!.style.setProperty(
          "--lift",
          reduce.matches ? "0px" : (index - p) * 48 + "px",
        );
        priorProgress = p;
      }
      if (engine) {
        if (then && !freeze.current) {
          engine.cost(ms - then);
          age += Math.min(ms - then, 80) / 1000;
        }
        const dt = then ? Math.min(100, ms - then) : 16;
        then = ms;
        let settling = false;
        for (const field of fields) {
          const target =
            reduce.matches && ["hover", "x", "y"].includes(field)
              ? 0
              : input.current[field];
          const d = target - smoothed[field];
          if (Math.abs(d) < 0.0005 || reduce.matches) smoothed[field] = target;
          else {
            smoothed[field] +=
              d * (1 - Math.exp(-dt / (field === "zoom" ? 166 : 72)));
            settling = true;
          }
        }
        const { x: mx, y: my, drag, zoom, hover } = smoothed;
        const hold = reduce.matches
          ? 1
          : 1 - Math.pow(2 * Math.abs(index - p), 5);
        try {
          engine.draw(
            reduce.matches ? (index === 7 ? 7 + (place - 3) / 14 : index) : p,
            age,
            document.documentElement.dataset.theme !== "dark",
            glass.current,
            mx,
            my,
            drag * hold,
            zoom * hold,
            hover,
          );
          if (settling) request();
        } catch (error) {
          console.error("Projection stopped", error);
          fail();
          return;
        }
        if (!freeze.current) request();
      }
    }
    seek.current = (to) => {
      syncHeader();
      const top =
        window.scrollY +
        section.getBoundingClientRect().top -
        inset +
        (travel() * clamp(to)) / last;
      window.scrollTo({ top, behavior: reduce.matches ? "instant" : "smooth" });
    };
    refresh.current = request;
    function visibility() {
      then = 0;
      request();
    }
    const io = new IntersectionObserver(([e]) => {
      onscreen = e.isIntersecting;
      section.toggleAttribute("data-projecting", onscreen);
      visibility();
    });
    io.observe(frame);
    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    observer.observe(section);
    const hdr = document.querySelector(".site-header");
    if (hdr) observer.observe(hdr);
    const theme = new MutationObserver(request);
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    reduce.addEventListener("change", motion);
    motion();
    resize();
    import("./HologramEngine")
      .then(({ start }) => {
        if (!alive) return;
        engine = start(el, request, fail);
        resize();
      })
      .catch(fail);
    return () => {
      alive = false;
      io.disconnect();
      observer.disconnect();
      theme.disconnect();
      cancelAnimationFrame(id);
      section.removeAttribute("data-projecting");
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
      reduce.removeEventListener("change", motion);
      engine?.dispose();
    };
  }, [failed]);
  if (failed)
    return (
      <section className={styles.fallback}>
        <h1>Alexander Hardinan</h1>
        {roles.slice(1).map((r, k) => (
          <article key={r[0]}>
            <Brand role={r} />
            <h2>{r[0]}</h2>
            <p>{r[1]}</p>
            {k === 6 && <p>{places.join(" · ")}</p>}
          </article>
        ))}
        <Links />
        <button type="button" onClick={() => setFailed(false)}>
          Retry 3D
        </button>
      </section>
    );
  const next = () => seek.current(active + 1);
  return (
    <section
      ref={root}
      className={styles.universe}
      aria-label="Chef Alex’s interactive profile"
    >
      <div ref={stage} className={styles.stage}>
        <div className={styles.shell}>
          <div className={styles.art}>
            <button
              type="button"
              className={styles.scene}
              aria-pressed={near}
              aria-label={near ? "Zoom out of 3D scene" : "Zoom into 3D scene"}
              aria-describedby="alex-rotate"
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                const a = input.current;
                a.id = e.pointerId;
                a.start = e.clientX;
                a.orig = a.drag;
                a.moved = false;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={pointer}
              onPointerUp={(e) => {
                if (e.isPrimary) input.current.id = -1;
              }}
              onPointerLeave={exit}
              onPointerCancel={exit}
              onKeyDown={(e) => {
                if (["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) {
                  e.preventDefault();
                  input.current.drag =
                    e.key === "Home"
                      ? 0
                      : input.current.drag +
                        (e.key === "ArrowLeft" ? -0.27 : 0.27);
                  refresh.current();
                }
              }}
              onClick={(e) => {
                if (e.detail && input.current.moved) return;
                input.current.zoom = near ? 0 : 1;
                setNear(!near);
                refresh.current();
              }}
            >
              <span ref={host} className={styles.screen} aria-hidden="true" />
            </button>
            <span id="alex-rotate" className={styles.hint}>
              <MoveHorizontal size={17} /> Drag to rotate ·{" "}
              {near ? "Tap to reset zoom" : "Tap to zoom"}
            </span>
          </div>
          <div className={styles.copy} aria-live="polite" aria-atomic="true">
            <Brand role={role} key={active} />
            <h1 className={styles.title} data-chapter={active}>
              <small>{chapter[0]}</small>
              <span>{chapter[1]}</span>
              {chapter[2] && <em>{chapter[2]}</em>}
            </h1>
            <p>{role[1]}</p>
            {active === 1 && (
              <div className={styles.index}>
                {[2, 3, 4, 5, 6, 7].map((j) => (
                  <button type="button" key={j} onClick={() => seek.current(j)}>
                    {chapters[j][3]}
                    <ArrowUpRight size={14} />
                  </button>
                ))}
              </div>
            )}
            {active === 7 && (
              <div className={styles.places}>
                {places.map((name, j) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={stop === j}
                    onClick={() => seek.current(7 + (j - 3) / 14)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
            {active === last ? (
              <Links />
            ) : (
              <div className={styles.actions}>
                <button type="button" onClick={next}>
                  {active === 0
                    ? "Start the journey"
                    : active === 1
                      ? "Begin with food"
                      : chapters[active + 1][3]}
                  <ArrowRight size={18} />
                </button>
                <a href="#about">
                  Profile <ArrowDown size={15} />
                </a>
              </div>
            )}
          </div>
          <nav className={styles.nav} aria-label="Cinematic controls">
            <button
              type="button"
              ref={opener}
              onClick={() => {
                overlay.current?.showModal();
                setMenu(true);
              }}
              aria-expanded={menu}
              aria-haspopup="dialog"
            >
              <Menu size={17} /> Chapters
            </button>
            <div className={styles.tools}>
              <button
                type="button"
                title="Clear glass"
                aria-label="Clear glass"
                aria-pressed={clear}
                onClick={() => {
                  glass.current = !clear;
                  setClear(!clear);
                  refresh.current();
                }}
              >
                <Contrast />
              </button>
              <button
                type="button"
                title={paused ? "Resume motion" : "Pause motion"}
                aria-label={paused ? "Resume motion" : "Pause motion"}
                onClick={() => {
                  freeze.current = !paused;
                  setPaused(!paused);
                  refresh.current();
                }}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button
                type="button"
                aria-label="Previous chapter"
                disabled={!active}
                onClick={() => seek.current(active - 1)}
              >
                <ArrowLeft />
              </button>
              <button
                type="button"
                aria-label="Next chapter"
                disabled={active === last}
                onClick={next}
              >
                <ArrowRight />
              </button>
            </div>
          </nav>
          <dialog
            ref={overlay}
            className={styles.dialog}
            aria-label="Chapters"
            onClose={() => setMenu(false)}
            onClick={(e) => {
              if (e.target === overlay.current) closeMenu();
            }}
          >
            <div>
              <header>
                Chapters
                <button
                  aria-label="Close chapters"
                  type="button"
                  onClick={closeMenu}
                >
                  <X />
                </button>
              </header>
              {chapters.map((r, i) => (
                <button
                  type="button"
                  key={r[3]}
                  aria-current={active === i ? "step" : undefined}
                  onClick={() => {
                    closeMenu();
                    seek.current(i);
                  }}
                >
                  {r[3]}
                  <ArrowUpRight size={16} />
                </button>
              ))}
            </div>
          </dialog>
        </div>
      </div>
    </section>
  );
}
