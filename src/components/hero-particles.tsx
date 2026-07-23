"use client";

import { useEffect, useMemo, useState } from "react";
import type { ISourceOptions } from "@tsparticles/engine";
import Particles, { initParticlesEngine } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";

const VISIBILITY_BOOST = 1.2;

function boostOpacity(value: number, max = 1): number {
  return Math.min(max, Number((value * VISIBILITY_BOOST).toFixed(3)));
}

function boostCount(value: number): number {
  return Math.max(1, Math.round(value * VISIBILITY_BOOST));
}

function boostNumber(value: number): number {
  return Number((value * VISIBILITY_BOOST).toFixed(2));
}

function createHeroParticlesOptions(
  isDark: boolean,
  reduceMotion: boolean
): ISourceOptions {
  const linksEnabled = true;

  const theme = isDark
    ? {
        particleColors: ["#f0eee9", "#d8d4cc", "#c0bdb6", "#efd07f"],
        linkColor: "#aaa69e",
        linkOpacity: boostOpacity(0.14),
        hoverOpacity: boostOpacity(0.32),
        particleOpacity: { max: boostOpacity(0.62), min: boostOpacity(0.24) },
        particleSize: { max: 3.4, min: 1.05 },
        particleCount: boostCount(reduceMotion ? 26 : 64),
      }
    : {
        particleColors: ["#15253f", "#2f496d", "#5f7ca6", "#d9b45f"],
        linkColor: "#304c72",
        linkOpacity: boostOpacity(0.2),
        hoverOpacity: boostOpacity(0.38),
        particleOpacity: { max: boostOpacity(0.68), min: boostOpacity(0.28) },
        particleSize: { max: 4.2, min: 1.2 },
        particleCount: boostCount(reduceMotion ? 28 : 62),
      };

  const speed = reduceMotion ? 0.28 : isDark ? 0.74 : 0.82;

  return {
    background: {
      color: {
        value: "transparent",
      },
    },
    detectRetina: true,
    fpsLimit: 60,
    fullScreen: {
      enable: false,
    },
    interactivity: {
      detectsOn: "canvas",
      events: {
        onClick: {
          enable: !reduceMotion,
          mode: "push",
        },
        onHover: {
          enable: !reduceMotion,
          mode: "grab",
        },
        resize: {
          delay: 0.2,
          enable: true,
        },
      },
      modes: {
        grab: {
          distance: 155,
          links: {
            opacity: theme.hoverOpacity,
          },
        },
        push: {
          quantity: 2,
        },
      },
    },
    particles: {
      color: {
        value: theme.particleColors,
      },
      links: {
        color: theme.linkColor,
        distance: isDark ? 136 : 148,
        enable: linksEnabled,
        opacity: theme.linkOpacity,
        width: boostNumber(isDark ? 1.2 : 1),
      },
      move: {
        direction: "none",
        enable: true,
        outModes: {
          default: "out",
        },
        random: true,
        speed,
        straight: false,
      },
      number: {
        density: {
          enable: true,
          height: 800,
          width: 1200,
        },
        value: theme.particleCount,
      },
      opacity: {
        animation: {
          enable: true,
          speed: reduceMotion ? 0.2 : 0.6,
          sync: false,
        },
        value: theme.particleOpacity,
      },
      shape: {
        type: "circle",
      },
      size: {
        animation: {
          enable: true,
          speed: reduceMotion ? 0.4 : 1.9,
          sync: false,
        },
        value: theme.particleSize,
      },
    },
    pauseOnBlur: true,
    pauseOnOutsideViewport: true,
  };
}

export function HeroParticles() {
  const [isReady, setIsReady] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let isMounted = true;

    initParticlesEngine(async (engine) => {
      await loadSlim(engine);
    }).then(() => {
      if (isMounted) {
        setIsReady(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncTheme = () => {
      setIsDark(root.classList.contains("dark"));
    };

    const syncMotion = () => {
      setReduceMotion(motionQuery.matches);
    };

    syncTheme();
    syncMotion();

    const observer = new MutationObserver(syncTheme);

    observer.observe(root, {
      attributeFilter: ["class"],
      attributes: true,
    });

    motionQuery.addEventListener("change", syncMotion);

    return () => {
      observer.disconnect();
      motionQuery.removeEventListener("change", syncMotion);
    };
  }, []);

  const options = useMemo(
    () => createHeroParticlesOptions(isDark, reduceMotion),
    [isDark, reduceMotion]
  );

  if (!isReady) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(21,37,63,0.26),transparent_44%),radial-gradient(circle_at_18%_20%,rgba(185,137,67,0.18),transparent_26%)] dark:bg-[radial-gradient(circle_at_top,rgba(216,181,107,0.22),transparent_52%)]"
      />
    );
  }

  return (
    <Particles
      id="landing-hero-particles"
      className="absolute inset-0 h-full w-full opacity-100"
      options={options}
    />
  );
}
