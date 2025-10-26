import React, { useEffect, useRef } from "react";

export default function SlotWheel({ label, value, setValue, min, max, step, unit = "" }) {
  const ref = useRef(null);

  // Handle scroll wheel or touchpad
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const handleScroll = (e) => {
      e.preventDefault();
      const delta = Math.sign(e.deltaY);
      setValue((v) => {
        let newVal = v - delta * step;
        if (newVal > max) newVal = max;
        if (newVal < min) newVal = min;
        return newVal;
      });
    };

    el.addEventListener("wheel", handleScroll, { passive: false });
    return () => el.removeEventListener("wheel", handleScroll);
  }, [min, max, step, setValue]);

  // Handle mobile swipe
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let startY = null;

    const handleTouchStart = (e) => {
      startY = e.touches[0].clientY;
    };
    const handleTouchMove = (e) => {
      if (startY == null) return;
      const deltaY = e.touches[0].clientY - startY;
      if (Math.abs(deltaY) > 40) {
        setValue((v) => {
          let newVal = v + (deltaY > 0 ? -step : step);
          if (newVal > max) newVal = max;
          if (newVal < min) newVal = min;
          return newVal;
        });
        startY = e.touches[0].clientY; // reset mid-swipe
      }
    };
    const handleTouchEnd = () => (startY = null);

    el.addEventListener("touchstart", handleTouchStart);
    el.addEventListener("touchmove", handleTouchMove);
    el.addEventListener("touchend", handleTouchEnd);

    return () => {
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
    };
  }, [min, max, step, setValue]);

  return (
    <div className="flex flex-col items-center select-none">
      <div ref={ref} className="relative w-20 h-24 flex items-center justify-center overflow-hidden">
        <div className="text-4xl font-semibold text-gray-700 transition-all duration-300 ease-in-out transform hover:scale-105">
          {value}
          {unit && <span className="text-lg text-gray-400 ml-1">{unit}</span>}
        </div>
      </div>
      <span className="mt-1 text-sm text-gray-500">{label}</span>
      <p className="text-[10px] text-gray-300">(scroll or swipe)</p>
    </div>
  );
}
