"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

const COMPACT_HEIGHT = 37;
const COMPACT_MIN_WIDTH = 126;
const COMPACT_MAX_WIDTH = 250;
const EXPANDED_MAX_WIDTH = 371;
const DEFAULT_MAX_BODY_HEIGHT = 420;
const VIEWPORT_EDGE = 12;
const VIEWPORT_BODY_RESERVE = 80;
const HORIZONTAL_PADDING = 14;
const TAB_RADIUS = COMPACT_HEIGHT / 2;
const BODY_RADIUS = 44;
const NECK_BLUR = 8;
const NECK_OVERLAP = NECK_BLUR * 3;
const FILTER_MARGIN = NECK_BLUR * 2 + 56;

const WIDTH_SPRING = { type: "spring" as const, duration: 0.5, bounce: 0.2 };
const HEIGHT_SPRING = { type: "spring" as const, duration: 0.62, bounce: 0.12 };
const CARD_HEIGHT_SPRING = { type: "spring" as const, duration: 0.62, bounce: 0 };
const BODY_SPRING = { type: "spring" as const, duration: 0.45, bounce: 0.15 };
const ENTRY_SPRING = { type: "spring" as const, duration: 0.55, bounce: 0.22 };

function IslandGooeyDefs({
  filterId,
  width,
  height,
}: {
  filterId: string;
  width: number;
  height: number;
}) {
  return (
    <defs>
      <filter
        id={filterId}
        filterUnits="userSpaceOnUse"
        x={-FILTER_MARGIN}
        y={-FILTER_MARGIN}
        width={width + FILTER_MARGIN * 2}
        height={height + FILTER_MARGIN * 2}
        colorInterpolationFilters="sRGB"
      >
        <feGaussianBlur in="SourceGraphic" stdDeviation={NECK_BLUR} result="blur" />
        <feColorMatrix
          in="blur"
          type="matrix"
          values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -10"
          result="goo"
        />
        <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        <feDropShadow dx="0" dy="12" stdDeviation="16" floodColor="#000000" floodOpacity="0.18" />
      </filter>
    </defs>
  );
}

export interface DynamicIslandProps {
  /** Controls whether the island is shown. Defaults to true. */
  visible?: boolean;
  /** Content on the leading side of the compact capsule. */
  compactLeading?: ReactNode;
  /** Content on the trailing side of the compact capsule. */
  compactTrailing?: ReactNode;
  /** Expanded content. When omitted, the island stays compact. */
  expanded?: ReactNode;
  /** Controlled expanded state. Omit to let the island manage it. */
  open?: boolean;
  /** Initial expanded state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called whenever the island wants to open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Called after the island finishes its exit animation. */
  onExitComplete?: () => void;
  /** Distance from the top of the viewport. */
  offset?: number | string | { top?: number | string };
  /** Maximum expanded width in pixels. */
  maxWidth?: number;
  /** Minimum compact width in pixels. */
  minWidth?: number;
  /** Maximum expanded body height in pixels. */
  maxHeight?: number;
  /** Accessible name for the expand/collapse control. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

function resolveTop(offset: DynamicIslandProps["offset"]): string {
  if (typeof offset === "number") return `${offset}px`;
  if (typeof offset === "string") return offset;
  const top = offset?.top;
  if (typeof top === "number") return `${top}px`;
  return top ?? "12px";
}

function useViewportSize() {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const update = () => {
      const root = document.documentElement;
      setSize({
        width: root.clientWidth || window.innerWidth,
        height: root.clientHeight || window.innerHeight,
      });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return size;
}

export function DynamicIsland({
  visible = true,
  compactLeading,
  compactTrailing,
  expanded,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onExitComplete,
  offset,
  maxWidth = EXPANDED_MAX_WIDTH,
  minWidth = COMPACT_MIN_WIDTH,
  maxHeight = DEFAULT_MAX_BODY_HEIGHT,
  ariaLabel,
  className,
  style,
}: DynamicIslandProps) {
  const reduce = useReducedMotion();
  const viewport = useViewportSize();
  const expandable = expanded !== undefined && expanded !== null;
  const controlled = openProp !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = expandable ? (controlled ? openProp : uncontrolledOpen) : false;

  const openRef = useRef(open);
  openRef.current = open;
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!expandable) return;
      if (!controlled) setUncontrolledOpen(next);
      onOpenChangeRef.current?.(next);
    },
    [controlled, expandable],
  );

  const toggle = useCallback(() => setOpen(!openRef.current), [setOpen]);

  useEffect(() => {
    if (!visible && !controlled) setUncontrolledOpen(defaultOpen);
  }, [controlled, defaultOpen, visible]);

  const hostRef = useRef<HTMLDivElement>(null);
  const headerContentRef = useRef<HTMLSpanElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const bodyContentRef = useRef<HTMLDivElement>(null);
  const [compactWidth, setCompactWidth] = useState(minWidth);
  const [bodyHeight, setBodyHeight] = useState(0);
  const bodyId = useId();
  const filterId = `sileo-island-${bodyId.replace(/:/g, "")}-goo`;

  useLayoutEffect(() => {
    if (!visible) return;
    const el = headerContentRef.current;
    if (!el) return;

    const measure = () => {
      const width = Math.ceil(el.offsetWidth + HORIZONTAL_PADDING * 2);
      if (width > 0) setCompactWidth((prev) => (prev === width ? prev : width));
    };

    measure();
    let raf = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [visible]);

  useLayoutEffect(() => {
    if (!expandable) {
      setBodyHeight(0);
      return;
    }
    const el = bodyContentRef.current;
    if (!el) return;

    const measure = () => {
      const height = Math.ceil(el.offsetHeight);
      setBodyHeight((prev) => (prev === height ? prev : height));
    };

    measure();
    let raf = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [expandable, visible]);

  useEffect(() => {
    if (!open) return;
    bodyRef.current?.scrollTo({ top: 0 });
  }, [open]);

  useEffect(() => {
    if (!expandable || !visible) return;
    bodyRef.current?.toggleAttribute("inert", !open);
  }, [expandable, open, visible]);

  useEffect(() => {
    if (!open || !visible) return;

    const onPointerDown = (event: PointerEvent) => {
      const host = hostRef.current;
      if (host && event.target instanceof Node && host.contains(event.target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, setOpen, visible]);

  const availableWidth = Math.max(
    0,
    (viewport.width || maxWidth + VIEWPORT_EDGE * 2) - VIEWPORT_EDGE * 2,
  );
  const expandedWidth = Math.max(0, Math.min(maxWidth, availableWidth));
  const compactMax = Math.min(COMPACT_MAX_WIDTH, expandedWidth);
  const resolvedCompactWidth = Math.max(
    Math.min(minWidth, compactMax),
    Math.min(compactWidth, compactMax),
  );
  const maxBodyHeight = Math.max(
    0,
    Math.min(maxHeight, viewport.height ? viewport.height - VIEWPORT_BODY_RESERVE : maxHeight),
  );
  const resolvedBodyHeight = Math.min(bodyHeight, maxBodyHeight);
  const shellWidth = open && expandable ? expandedWidth : resolvedCompactWidth;
  const shellHeight = COMPACT_HEIGHT + (open && expandable ? resolvedBodyHeight : 0);
  const pillX = (expandedWidth - resolvedCompactWidth) / 2;
  const tabHeight =
    COMPACT_HEIGHT + (open && expandable ? Math.min(NECK_OVERLAP, resolvedBodyHeight) : 0);
  const bodyTarget = open && expandable ? resolvedBodyHeight : 0;
  const hostStyle = {
    "--sileo-island-height": `${COMPACT_HEIGHT}px`,
    "--sileo-island-top": resolveTop(offset),
    ...style,
  } as CSSProperties;

  return (
    <div ref={hostRef} data-sileo-island className={className} style={hostStyle}>
      <AnimatePresence onExitComplete={onExitComplete}>
        {visible && (
          <motion.div
            data-sileo-island-presence
            initial={reduce ? false : { opacity: 0, y: -8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
            transition={reduce ? { duration: 0 } : ENTRY_SPRING}
          >
            <motion.div
              data-sileo-island-shell
              data-open={open}
              data-expandable={expandable}
              initial={false}
              animate={{ width: shellWidth, height: shellHeight }}
              transition={
                reduce ? { duration: 0 } : { width: WIDTH_SPRING, height: CARD_HEIGHT_SPRING }
              }
            >
              <svg
                data-sileo-island-svg
                aria-hidden="true"
                width={expandedWidth}
                height={shellHeight}
                viewBox={`0 0 ${expandedWidth} ${shellHeight}`}
              >
                <IslandGooeyDefs filterId={filterId} width={expandedWidth} height={shellHeight} />
                <g filter={`url(#${filterId})`}>
                  <motion.rect
                    data-sileo-island-tab
                    x={pillX}
                    y={0}
                    rx={TAB_RADIUS}
                    ry={TAB_RADIUS}
                    fill="var(--sileo-island-bg, #0b0b0c)"
                    initial={false}
                    animate={{ width: resolvedCompactWidth, height: tabHeight }}
                    transition={
                      reduce ? { duration: 0 } : { width: WIDTH_SPRING, height: HEIGHT_SPRING }
                    }
                  />
                  <motion.rect
                    data-sileo-island-card
                    x={0}
                    y={COMPACT_HEIGHT}
                    width={expandedWidth}
                    rx={BODY_RADIUS}
                    ry={BODY_RADIUS}
                    fill="var(--sileo-island-bg, #0b0b0c)"
                    initial={false}
                    animate={{ height: bodyTarget }}
                    transition={reduce ? { duration: 0 } : CARD_HEIGHT_SPRING}
                  />
                </g>
              </svg>

              <button
                type="button"
                data-sileo-island-header
                aria-label={ariaLabel}
                aria-expanded={expandable ? open : undefined}
                aria-controls={expandable ? bodyId : undefined}
                disabled={!expandable}
                onClick={toggle}
                style={{ width: resolvedCompactWidth }}
              >
                <span ref={headerContentRef} data-sileo-island-header-content>
                  {compactLeading !== undefined && compactLeading !== null && (
                    <span data-sileo-island-leading>{compactLeading}</span>
                  )}
                  {compactTrailing !== undefined && compactTrailing !== null && (
                    <span data-sileo-island-trailing>{compactTrailing}</span>
                  )}
                </span>
              </button>

              {expandable && (
                <motion.div
                  ref={bodyRef}
                  id={bodyId}
                  data-sileo-island-body
                  data-open={open}
                  aria-hidden={!open}
                  initial={false}
                  animate={{
                    opacity: open ? 1 : 0,
                    y: reduce || open ? 0 : -4,
                    scale: reduce || open ? 1 : 0.995,
                    filter: reduce || open ? "blur(0px)" : "blur(4px)",
                  }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : {
                          opacity: { duration: 0.18 },
                          y: BODY_SPRING,
                          scale: BODY_SPRING,
                          filter: { duration: 0.18 },
                        }
                  }
                  style={{ width: expandedWidth }}
                >
                  <div ref={bodyContentRef} data-sileo-island-body-content>
                    {expanded}
                  </div>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
