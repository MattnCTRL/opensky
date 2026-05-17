"use client";

import { useEffect } from "react";

const GLYPHS = ["✦", "✧", "★", "✨", "·"];

export function SparkleCursor({ color }: { color: string }) {
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    let last = 0;
    function onMove(e: MouseEvent) {
      const now = Date.now();
      if (now - last < 40) return;
      last = now;
      const s = document.createElement("span");
      s.className = "sparkle";
      s.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      s.style.left = e.clientX + "px";
      s.style.top = e.clientY + "px";
      s.style.color = color;
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 800);
    }
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [color]);

  return null;
}
