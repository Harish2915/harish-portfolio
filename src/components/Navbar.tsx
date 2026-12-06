"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import emblem from "../../public/logo/emblem.png";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useAnimationContext } from "@/context/AnimationContext";
import {
  ArrowRight,
  Home,
  User,
  Code2,
  Folder,
  Briefcase,
  GraduationCap,
  Mail,
} from "lucide-react";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface NavItem {
  name: string;
  href: string;
  id: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { name: "Home", href: "/home", id: "home", icon: Home },
  { name: "About", href: "/about", id: "about", icon: User },
  { name: "Skills", href: "/skills", id: "skills", icon: Code2 },
  { name: "Projects", href: "/projects", id: "projects", icon: Folder },
  { name: "Experience", href: "/experience", id: "experience", icon: Briefcase },
  { name: "Education", href: "/education", id: "education", icon: GraduationCap },
  { name: "Contact", href: "/contact", id: "contact", icon: Mail },
];

const visibleNavItems = navItems.filter((item) => item.id !== "home");

const getNavByPath = (pathname: string): NavItem => {
  const clean = pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
  if (!clean || clean === "home") return navItems[0];
  const found = navItems.find(
    (item) =>
      item.id.toLowerCase() === clean ||
      item.href.replace(/^\/+/, "").toLowerCase() === clean
  );
  return found || navItems[0];
};

export default function Navbar() {
  const [activeItem, setActiveItem] = useState("Home");
  const activeItemRef = useRef("Home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const scrolledRef = useRef(false);
  const shouldReduceMotion = useReducedMotion();
  const { introReady, setProgrammaticTarget } = useAnimationContext();

  // Track programmatically triggered scrolling to prevent observer interference
  const isProgrammaticScroll = useRef(false);
  const programmaticTargetId = useRef<string | null>(null);
  const programmaticTargetName = useRef<string | null>(null);
  const scrollEndTimeout = useRef<NodeJS.Timeout | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  const setActive = (name: string) => {
    if (activeItemRef.current !== name) {
      activeItemRef.current = name;
      setActiveItem(name);
    }
  };

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: NavItem
  ) => {
    e.preventDefault();

    setActive(item.name);

    isProgrammaticScroll.current = true;
    programmaticTargetId.current = item.id;
    programmaticTargetName.current = item.name;
    setProgrammaticTarget(item.id);

    if (window.location.pathname !== item.href) {
      window.history.pushState(null, "", item.href);
    }

    const element = document.getElementById(item.id);
    if (element) {
      const navOffset = headerRef.current
        ? headerRef.current.getBoundingClientRect().height
        : 72;
      const elementTop = element.getBoundingClientRect().top + window.scrollY;

      window.scrollTo({
        top: item.id === "home" ? 0 : Math.max(0, elementTop - navOffset),
        behavior: "smooth",
      });
    }

    if (scrollEndTimeout.current) clearTimeout(scrollEndTimeout.current);
    scrollEndTimeout.current = setTimeout(() => {
      isProgrammaticScroll.current = false;
      programmaticTargetId.current = null;
      programmaticTargetName.current = null;
      setProgrammaticTarget(null);
    }, 1200);

    setMobileMenuOpen(false);
  };

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }

    const initialItem = getNavByPath(window.location.pathname);
    setActive(initialItem.name);

    if (initialItem.id === "home") {
      if (window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    } else {
      isProgrammaticScroll.current = true;
      programmaticTargetId.current = initialItem.id;
      programmaticTargetName.current = initialItem.name;
      setProgrammaticTarget(initialItem.id);

      const scrollToTarget = () => {
        const el = document.getElementById(initialItem.id);
        if (el) {
          const navOffset = headerRef.current
            ? headerRef.current.getBoundingClientRect().height
            : 72;
          const elementTop = el.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({
            top: Math.max(0, elementTop - navOffset),
            behavior: "instant",
          });
        }
      };

      scrollToTarget();
      requestAnimationFrame(scrollToTarget);

      if (scrollEndTimeout.current) clearTimeout(scrollEndTimeout.current);
      scrollEndTimeout.current = setTimeout(() => {
        isProgrammaticScroll.current = false;
        programmaticTargetId.current = null;
        programmaticTargetName.current = null;
        setProgrammaticTarget(null);
      }, 500);
    }

    // Cache section DOM elements once instead of querying on every scroll frame
    const cachedSections = navItems
      .map((item) => ({
        name: item.name,
        id: item.id,
        href: item.href,
        el: document.getElementById(item.id),
      }))
      .filter((s): s is { name: string; id: string; href: string; el: HTMLElement } => s.el !== null);

    const computeActiveSection = () => {
      if (isProgrammaticScroll.current) {
        return;
      }

      const scrollY = window.scrollY;

      if (scrollY < 60) {
        setActive("Home");
        if (window.location.pathname !== "/home" && window.location.pathname !== "/") {
          window.history.replaceState(null, "", "/home");
        }
        return;
      }

      if (cachedSections.length === 0) return;

      const isAtBottom =
        window.innerHeight + scrollY >= document.documentElement.scrollHeight - 50;
      if (isAtBottom) {
        const lastSec = cachedSections[cachedSections.length - 1];
        setActive(lastSec.name);
        if (window.location.pathname !== lastSec.href) {
          window.history.replaceState(null, "", lastSec.href);
        }
        return;
      }

      const detectionLine = 120;
      let currentActive: { name: string; href: string } | null = null;
      let bestDist = Infinity;

      for (const sec of cachedSections) {
        const rect = sec.el.getBoundingClientRect();
        if (rect.top <= detectionLine && rect.bottom > detectionLine) {
          currentActive = sec;
          break;
        }
        if (rect.top <= detectionLine) {
          const dist = detectionLine - rect.top;
          if (dist < bestDist) {
            bestDist = dist;
            currentActive = sec;
          }
        }
      }

      if (currentActive) {
        setActive(currentActive.name);
        if (window.location.pathname !== currentActive.href) {
          window.history.replaceState(null, "", currentActive.href);
        }
      }
    };

    const handlePopState = () => {
      const matched = getNavByPath(window.location.pathname);

      setActive(matched.name);
      isProgrammaticScroll.current = true;
      programmaticTargetId.current = matched.id;
      programmaticTargetName.current = matched.name;
      setProgrammaticTarget(matched.id);

      if (matched.id === "home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        const element = document.getElementById(matched.id);
        if (element) {
          const navOffset = headerRef.current
            ? headerRef.current.getBoundingClientRect().height
            : 72;
          const elementTop = element.getBoundingClientRect().top + window.scrollY;

          window.scrollTo({
            top: Math.max(0, elementTop - navOffset),
            behavior: "smooth",
          });
        }
      }

      if (scrollEndTimeout.current) clearTimeout(scrollEndTimeout.current);
      scrollEndTimeout.current = setTimeout(() => {
        isProgrammaticScroll.current = false;
        programmaticTargetId.current = null;
        programmaticTargetName.current = null;
        setProgrammaticTarget(null);
      }, 1200);
    };

    window.addEventListener("popstate", handlePopState);

    const handlePortfolioNavigate = (e: Event) => {
      const customEvent = e as CustomEvent<{ id: string; href: string }>;
      const { id, href } = customEvent.detail || {};
      const targetItem =
        navItems.find((it) => it.id === id || it.href === href) ||
        getNavByPath(href || id);

      if (targetItem) {
        setActive(targetItem.name);
        isProgrammaticScroll.current = true;
        programmaticTargetId.current = targetItem.id;
        programmaticTargetName.current = targetItem.name;
        setProgrammaticTarget(targetItem.id);

        if (scrollEndTimeout.current) clearTimeout(scrollEndTimeout.current);
        scrollEndTimeout.current = setTimeout(() => {
          isProgrammaticScroll.current = false;
          programmaticTargetId.current = null;
          programmaticTargetName.current = null;
          setProgrammaticTarget(null);
        }, 1200);
      }
    };

    window.addEventListener(
      "portfolio-navigate",
      handlePortfolioNavigate as EventListener
    );

    const handleUserInterrupt = () => {
      if (isProgrammaticScroll.current) {
        isProgrammaticScroll.current = false;
        programmaticTargetId.current = null;
        programmaticTargetName.current = null;
        setProgrammaticTarget(null);
        if (scrollEndTimeout.current) {
          clearTimeout(scrollEndTimeout.current);
        }
      }
    };

    window.addEventListener("wheel", handleUserInterrupt, { passive: true });
    window.addEventListener("touchstart", handleUserInterrupt, { passive: true });

    let rafId: number | null = null;
    const handleScroll = () => {
      const nextScrolled = window.scrollY > 20;
      if (scrolledRef.current !== nextScrolled) {
        scrolledRef.current = nextScrolled;
        setScrolled(nextScrolled);
      }

      if (isProgrammaticScroll.current) {
        if (scrollEndTimeout.current) {
          clearTimeout(scrollEndTimeout.current);
        }
        scrollEndTimeout.current = setTimeout(() => {
          const targetName = programmaticTargetName.current;
          isProgrammaticScroll.current = false;
          programmaticTargetId.current = null;
          programmaticTargetName.current = null;
          setProgrammaticTarget(null);
          if (targetName) {
            setActive(targetName);
          } else {
            computeActiveSection();
          }
        }, 150);
        return;
      }

      if (rafId === null) {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          computeActiveSection();
        });
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener(
        "portfolio-navigate",
        handlePortfolioNavigate as EventListener
      );
      window.removeEventListener("wheel", handleUserInterrupt);
      window.removeEventListener("touchstart", handleUserInterrupt);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      if (scrollEndTimeout.current) {
        clearTimeout(scrollEndTimeout.current);
      }
    };
  }, [setProgrammaticTarget]);

  const contactItem =
    navItems.find((item) => item.id === "contact") ||
    navItems[navItems.length - 1];

  return (
    <motion.header
      ref={headerRef}
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
      animate={
        introReady
          ? { opacity: 1, y: 0 }
          : shouldReduceMotion
            ? { opacity: 0 }
            : { opacity: 0, y: -12 }
      }
      transition={{
        duration: shouldReduceMotion ? 0.2 : 0.5,
        ease: LUXURY_EASE,
      }}
      className="fixed top-0 left-0 right-0 z-50 pt-2.5 min-[360px]:pt-3 sm:pt-4 pb-1 px-3 sm:px-6 md:px-10 pointer-events-none"
    >
      <div className="w-full max-w-[1440px] mx-auto flex items-center justify-center relative">
        {/* Left glowing hairline accent extending from the floating pill */}
        <div
          aria-hidden="true"
          className="hidden min-[1000px]:block flex-1 h-[1.5px] max-w-[220px] bg-gradient-to-r from-transparent via-[#ea580c]/35 to-[#ea580c]/80"
        />

        {/* Floating Rounded Pill Container */}
        <div
          className={`pointer-events-auto relative flex items-center justify-between gap-2 sm:gap-3 lg:gap-4 w-full min-[1000px]:w-auto px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-full transition-[background-color,border-color,box-shadow] duration-250 ${scrolled || activeItem !== "Home"
            ? "bg-white/95 backdrop-blur-xl border border-zinc-200/90 shadow-[0_10px_32px_rgba(18,34,27,0.10),0_2px_8px_rgba(234,88,12,0.08)]"
            : "bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_8px_28px_rgba(18,34,27,0.08),0_2px_8px_rgba(234,88,12,0.06)]"
            }`}
        >
          {/* Left Brand Monogram inside Pill */}
          <motion.a
            href="/home"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            animate={
              introReady
                ? { opacity: 1, y: 0 }
                : shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -6 }
            }
            transition={{
              duration: 0.45,
              delay: shouldReduceMotion || !introReady ? 0 : 0.05,
              ease: LUXURY_EASE,
            }}
            onClick={(e) => handleNavClick(e, navItems[0])}
            className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#faf7f2] border border-zinc-200/80 shadow-2xs group select-none cursor-pointer shrink-0 transition-transform duration-300 hover:scale-105"
            aria-label="Harish Home"
          >
            <Image
              src={emblem}
              alt="Harish Monogram"
              className="w-5.5 h-5.5 sm:w-6 sm:h-6 object-contain"
              loading="eager"
              priority
            />
          </motion.a>

          {/* Desktop Navigation Links (>= 1000px) with active rounded pill */}
          <nav className="hidden min-[1000px]:flex items-center gap-0.5 lg:gap-1">
            {visibleNavItems.map((item, idx) => {
              const isActive = activeItem === item.name;
              const Icon = item.icon;
              return (
                <motion.a
                  key={item.name}
                  href={item.href}
                  initial={
                    shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }
                  }
                  animate={
                    introReady
                      ? { opacity: 1, y: 0 }
                      : shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -6 }
                  }
                  transition={{
                    duration: 0.4,
                    delay: shouldReduceMotion || !introReady ? 0 : 0.08 + idx * 0.03,
                    ease: LUXURY_EASE,
                  }}
                  onClick={(e) => handleNavClick(e, item)}
                  className={`relative px-2.5 lg:px-3 xl:px-3.5 py-1.5 rounded-full flex items-center gap-1.5 text-xs lg:text-[13px] font-medium transition-colors duration-200 cursor-pointer select-none whitespace-nowrap ${isActive
                    ? "text-white font-semibold"
                    : "text-zinc-700 hover:text-[#12221b]"
                    }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#ff6a00] to-[#ea580c] shadow-[0_4px_14px_rgba(234,88,12,0.28)]"
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.42,
                        ease: LUXURY_EASE,
                      }}
                    />
                  )}
                  <Icon
                    className={`relative z-10 w-3.5 h-3.5 shrink-0 transition-colors duration-200 ${isActive ? "text-white" : "text-zinc-500"
                      }`}
                  />
                  <span className="relative z-10">{item.name}</span>
                </motion.a>
              );
            })}
          </nav>

          {/* Right Action Button ("Let's Talk →") & Mobile Menu Toggle */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            animate={
              introReady
                ? { opacity: 1, y: 0 }
                : shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -6 }
            }
            transition={{
              duration: 0.45,
              delay:
                shouldReduceMotion || !introReady
                  ? 0
                  : 0.08 + visibleNavItems.length * 0.03,
              ease: LUXURY_EASE,
            }}
            className="flex items-center gap-2 shrink-0"
          >
            <motion.a
              href="/contact"
              whileHover={shouldReduceMotion ? undefined : { y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.2, ease: LUXURY_EASE }}
              onClick={(e) => handleNavClick(e, contactItem)}
              className="inline-flex relative items-center justify-center px-3.5 py-1.5 sm:px-4.5 sm:py-2 rounded-full text-xs sm:text-[13px] font-medium text-white transition-all duration-300 ease-out bg-[#163327] hover:bg-[#1c3d2f] border border-[#234b39] hover:border-[#2f614a] shadow-[0_2px_10px_rgba(22,51,39,0.20)] hover:shadow-[0_6px_16px_rgba(22,51,39,0.28)] shrink-0 cursor-pointer group"
            >
              <span>Let&apos;s Talk</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </motion.a>

            {/* Circular Mobile Menu Button (< 1000px) */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="min-[1000px]:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#faf7f2] hover:bg-white text-[#12221b] focus:outline-none transition-all duration-200 border border-zinc-200/90 hover:border-zinc-300 shadow-2xs flex items-center justify-center cursor-pointer"
              aria-label="Toggle menu"
            >
              <svg
                className="w-4 h-4 sm:w-4.5 sm:h-4.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </motion.div>

          {/* Mobile Dropdown anchored cleanly beneath floating pill */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{
                  duration: shouldReduceMotion ? 0.1 : 0.2,
                  ease: LUXURY_EASE,
                }}
                className="absolute top-[calc(100%+10px)] left-0 right-0 p-3.5 bg-white/95 backdrop-blur-xl rounded-2xl border border-zinc-200/85 shadow-[0_12px_36px_rgba(18,34,27,0.12)] min-[1000px]:hidden flex flex-col space-y-1.5 z-50"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeItem === item.name;
                  return (
                    <a
                      key={item.name}
                      href={item.href}
                      onClick={(e) => handleNavClick(e, item)}
                      className={`px-3.5 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2.5 ${isActive
                        ? "bg-gradient-to-r from-[#ff6a00] to-[#ea580c] text-white font-semibold shadow-[0_4px_12px_rgba(234,88,12,0.22)]"
                        : "text-zinc-700 hover:bg-zinc-100"
                        }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-zinc-500"
                          }`}
                      />
                      <span>{item.name}</span>
                    </a>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right glowing hairline accent extending from the floating pill */}
        <div
          aria-hidden="true"
          className="hidden min-[1000px]:block flex-1 h-[1.5px] max-w-[220px] bg-gradient-to-l from-transparent via-[#163327]/30 to-[#ea580c]/75"
        />
      </div>
    </motion.header>
  );
}
