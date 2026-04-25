"use client";

import { useEffect, useMemo, useState } from "react";
import type { ISourceOptions } from "@tsparticles/engine";
import Particles, { initParticlesEngine } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";
import { usePathname } from "next/navigation";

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

function createGlobalParticlesOptions(
  isDark: boolean,
  reduceMotion: boolean,
  isAuthPage: boolean,
  isLandingPage: boolean
): ISourceOptions {
  const baseParticleCount = reduceMotion
    ? isAuthPage
      ? 34
      : isDark
      ? 22
      : 28
    : isAuthPage
    ? 86
    : isLandingPage
    ? isDark
      ? 30
      : 40
    : isDark
    ? 65
    : 80;

  const theme = isDark
    ? {
        particleColors: isAuthPage
          ? ["#dce9ff", "#b9d0f5", "#f1d38f", "#91aedf"]
          : ["#9eb7dc", "#d6b46e", "#7e96bc"],
        linkColor: "#afc5e4",
        linkOpacity: boostOpacity(
          isAuthPage ? 0.18 : isLandingPage ? 0.055 : 0.25
        ),
        particleOpacity: isAuthPage
          ? { max: boostOpacity(0.42), min: boostOpacity(0.12) }
          : isLandingPage
          ? { max: boostOpacity(0.2), min: boostOpacity(0.06) }
          : { max: boostOpacity(0.5), min: boostOpacity(0.15) },
      }
    : {
        particleColors: isAuthPage
          ? ["#112642", "#28456c", "#446899", "#aa7837"]
          : ["#213654", "#3f5f87", "#b98943"],
        linkColor: "#3d597f",
        linkOpacity: boostOpacity(
          isAuthPage ? 0.17 : isLandingPage ? 0.08 : 0.22
        ),
        particleOpacity: isAuthPage
          ? { max: boostOpacity(0.44), min: boostOpacity(0.13) }
          : isLandingPage
          ? { max: boostOpacity(0.24), min: boostOpacity(0.075) }
          : { max: boostOpacity(0.55), min: boostOpacity(0.18) },
      };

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
      detectsOn: "window",
      events: {
        onClick: {
          enable: true,
          mode: "push",
        },
        onHover: {
          enable: true,
          mode: "grab",
        },
        resize: {
          delay: 0.2,
          enable: true,
        },
      },
      modes: {
        grab: {
          distance: 180,
          links: {
            opacity: 0.5,
          },
        },
        push: {
          quantity: 4,
        },
      },
    },
    particles: {
      color: {
        value: theme.particleColors,
      },
      links: {
        color: theme.linkColor,
        distance: isAuthPage ? 170 : isDark ? 180 : 200,
        enable: true,
        opacity: theme.linkOpacity,
        width: boostNumber(isDark ? 1.5 : 1.3),
      },
      move: {
        direction: "none",
        enable: true,
        outModes: {
          default: "out",
        },
        random: true,
        speed: reduceMotion
          ? 0.2
          : isAuthPage
          ? 0.42
          : isLandingPage
          ? 0.22
          : isDark
          ? 0.45
          : 0.55,
        straight: false,
      },
      number: {
        density: {
          enable: true,
          height: 900,
          width: 1500,
        },
        value: boostCount(baseParticleCount),
      },
      opacity: {
        animation: {
          enable: true,
          speed: reduceMotion ? 0.22 : isAuthPage ? 0.88 : isDark ? 0.8 : 1.0,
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
          speed: reduceMotion ? 0.4 : isAuthPage ? 1.85 : isDark ? 1.8 : 2.2,
          sync: false,
        },
        value: {
          max: isAuthPage ? 4.2 : isDark ? 4.5 : 5.0,
          min: isAuthPage ? 0.9 : isDark ? 1.2 : 1.5,
        },
      },
    },
    pauseOnBlur: true,
    pauseOnOutsideViewport: true,
  };
}

export function GlobalParticles() {
  const pathname = usePathname();
  const [isReady, setIsReady] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isLandingPage = pathname === "/" || pathname === "/landing";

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
    () =>
      createGlobalParticlesOptions(
        isDark,
        reduceMotion,
        isAuthPage,
        isLandingPage
      ),
    [isDark, reduceMotion, isAuthPage, isLandingPage]
  );

  if (!isReady) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`site-particles-layer fixed inset-0 pointer-events-none z-[1] ${isAuthPage ? "site-particles-layer--boost" : ""}`}
    >
      <Particles
        id="global-particles-layer"
        className="absolute inset-0 h-full w-full"
        options={options}
      />
    </div>
  );
}
