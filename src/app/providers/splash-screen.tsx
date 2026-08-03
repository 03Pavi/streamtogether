"use client";

import React, { useEffect, useState } from "react";

export const SplashScreen: React.FC = () => {
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    // Trigger fade out after animation finishes
    const timer = setTimeout(() => {
      setVisible(false);
    }, 2800);

    // Complete unmount after fade-out transition duration (0.8s)
    const removeTimer = setTimeout(() => {
      setMounted(false);
    }, 3600);

    return () => {
      clearTimeout(timer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!mounted) return null;

  const word = "PLAYTOGETHER";
  const letters = word.split("");

  return (
    <div className={`pwa-splash-container ${!visible ? "fade-out" : ""}`}>
      <div className="pwa-splash-logo">
        {letters.map((letter, index) => {
          const colorClass = index < 4 ? "red" : "green"; // "PLAY" (red), "TOGETHER" (green)
          return (
            <span
              key={index}
              className={`pwa-splash-letter ${colorClass}`}
            >
              {letter}
            </span>
          );
        })}
      </div>
    </div>
  );
};
