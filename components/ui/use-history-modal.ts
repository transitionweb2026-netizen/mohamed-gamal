"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

/** Marks a history entry that a dialog pushed (value: the dialog's URL). */
const KEY = "__dialogUrl";

/** True for a plain left click (no modifier, no new tab) that a dialog may take over. */
export function isPlainClick(e: React.MouseEvent<HTMLAnchorElement>): boolean {
  const target = e.currentTarget.getAttribute("target");
  return !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && (!target || target === "_self");
}

/**
 * A dialog that lives at a real URL. Opening it pushes the item's own page
 * address (history.pushState — Next.js keeps usePathname in sync and renders
 * nothing new); Back closes it, Forward reopens it, and closing it from the
 * dialog goes back to the page it was opened from. Loading the address
 * directly still renders the full standalone page.
 *
 * `restoreOnMount`: for dialogs rendered by a page (not the layout), reopen
 * the dialog when that page is shown again through Back/Forward at a dialog
 * entry. Layout-level dialogs instead forget a stale marker on a full load,
 * where the standalone page is already on screen.
 */
export function useHistoryModal<T>({ resolve, listingUrl, restoreOnMount }: { resolve: (pathname: string) => T | null | undefined; listingUrl: string; restoreOnMount: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState<{ item: T; url: string } | null>(null);
  const resolveRef = useRef(resolve);
  useEffect(() => {
    resolveRef.current = resolve;
  });

  useEffect(() => {
    const state = window.history.state as Record<string, unknown> | null;
    if (state?.[KEY] === window.location.pathname) {
      const item = restoreOnMount ? resolveRef.current(window.location.pathname) : null;
      if (item) {
        setOpen({ item, url: window.location.pathname });
      } else if (!restoreOnMount) {
        const rest = { ...state };
        delete rest[KEY];
        window.history.replaceState(rest, "");
      }
    }
    const onPop = (e: PopStateEvent) => {
      const path = window.location.pathname;
      const item = (e.state as Record<string, unknown> | null)?.[KEY] === path ? resolveRef.current(path) : null;
      setOpen(item ? { item, url: path } : null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [restoreOnMount]);

  // Leaving for another page (a link followed from inside the dialog) closes it.
  const shownAt = useRef<string | null>(null);
  useEffect(() => {
    if (!open) {
      shownAt.current = null;
      return;
    }
    if (pathname === open.url) shownAt.current = pathname;
    else if (shownAt.current === open.url) setOpen(null);
  }, [pathname, open]);

  /** Opens `item` at `url`; returns false (let the link navigate) when already on that page. */
  const show = useCallback((item: T, url: string): boolean => {
    if (window.location.pathname === url) return false;
    const state = window.history.state as Record<string, unknown> | null;
    if (state?.[KEY]) window.history.replaceState({ [KEY]: url }, "", url);
    else window.history.pushState({ [KEY]: url }, "", url);
    setOpen({ item, url });
    return true;
  }, []);

  const close = useCallback(() => {
    const state = window.history.state as Record<string, unknown> | null;
    if (state?.[KEY] === window.location.pathname) {
      window.history.back(); // popstate closes the dialog
    } else {
      setOpen(null);
      router.replace(listingUrl, { scroll: false });
    }
  }, [router, listingUrl]);

  return { open, show, close };
}
