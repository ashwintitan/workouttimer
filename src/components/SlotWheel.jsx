import React, { useEffect, useRef, useState } from "react";

/**
 * SlotWheel
 * Props:
 *  - label (string)
 *  - value (number)
 *  - setValue (function)  // React setState or (v)=>...
 *  - min (number)
 *  - max (number)
 *  - step (number)
 *  - unit (string) optional
 */
export default function SlotWheel({ label, value, setValue, min = 0, max = 100, step = 1, unit = "" }) {
  const ref = useRef(null);
  const touchStartY = useRef(null);
  const [anim, setAnim] = useState(false);

  // clamp helper
  const clamp = (n) => Math.max(min, Math.min(max, n));

  // central change function (ensures number input)
  const changeBy = (delta) => {
    // support setValue being either setter or custom setter
    setValue((prev) => {
      const base = typeof prev === "number" ? prev : (typeof value === "number" ? value : 0);
      const next = clamp(base + delta);
      return next;
    });
    // trigger a tiny visual pulse
    setAnim(true);
    window.setTimeout(() => setAnim(false), 160);
  };

  // wheel (mouse / touchpad)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onWheel = (e) => {
      // important to prevent page scroll when interacting
      e.preventDefault();
      // deltaY is positive when scrolling downwards. We want scroll-up -> increase
      const dir = e.deltaY < 0 ? 1 : -1;
      changeBy(dir * step);
    };

    // MUST set passive:false so preventDefault works
    el.addEventListener("wheel", onWheel, { passive: false });

    return () => el.removeEventListener("wheel", onWheel);
  }, [step, min, max, setValue, value]);

  // touch swipe for mobile
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onTouchStart = (e) => {
      touchStartY.current = e.touches[0].clientY;
    };
    const onTouchMove = (e) => {
      if (touchStartY.current == null) return;
      const cur = e.touches[0].clientY;
      const diff = touchStartY.current - cur;
      // small threshold to avoid accidental moves
      if (Math.abs(diff) > 30) {
        const dir = diff > 0 ? 1 : -1;
        changeBy(dir * step);
        touchStartY.current = cur; // allow continuous swiping
      }
    };
    const onTouchEnd = () => (touchStartY.current = null);

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    el.addEventListener("touchend", onTouchEnd);

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [step, min, max, setValue, value]);

  // keyboard accessibility (arrow up/down, PageUp/PageDown)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onKey = (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        changeBy(step);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        changeBy(-step);
      } else if (e.key === "PageUp") {
        e.preventDefault();
        changeBy(step * 5);
      } else if (e.key === "PageDown") {
        e.preventDefault();
        changeBy(-step * 5);
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [step, min, max, setValue, value]);

  // small helper to render wheel ticks (visual only)
  const renderTicks = () => {
    const ticks = [];
    // show previous, current, next values visually
    const prev = clamp(value - step);
    const next = clamp(value + step);
    ticks.push(<div key="prev" className="text-sm text-gray-400">{prev}{unit}</div>);
    ticks.push(<div key="cur" className="text-3xl font-semibold text-gray-800">{value}{unit}</div>);
    ticks.push(<div key="next" className="text-sm text-gray-400">{next}{unit}</div>);
    return ticks;
  };

  return (
    <div className="flex flex-col items-center select-none">
      <div
        ref={ref}
        tabIndex={0} // makes it focusable so wheel/keyboard events work reliably
        role="spinbutton"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label}
        className={`w-28 h-28 rounded-xl bg-white/95 shadow-md flex flex-col items-center justify-center overflow-hidden outline-none focus:ring-2 focus:ring-indigo-300 transition-transform duration-150 ${anim ? "scale-102" : ""}`}
        style={{ WebkitTapHighlightColor: "transparent", touchAction: "none" }} // disable default touch action
      >
        <div className="flex flex-col items-center gap-1 pointer-events-none">
          {renderTicks()}
        </div>
      </div>

      <div className="mt-2 text-sm text-gray-600">{label}</div>

      <div className="flex gap-2 mt-2">
        <button
          onClick={() => changeBy(-step)}
          className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 active:scale-95"
          aria-label={`decrease ${label}`}
        >
          −
        </button>
        <button
          onClick={() => changeBy(step)}
          className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 active:scale-95"
          aria-label={`increase ${label}`}
        >
          +
        </button>
      </div>

      <div className="text-[10px] text-gray-300 mt-1">(scroll / swipe / arrows)</div>
    </div>
  );
}
