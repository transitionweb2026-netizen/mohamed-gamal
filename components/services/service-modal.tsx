"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useId } from "react";
import { X } from "lucide-react";
import { localizeHref, splitLocale, type Locale } from "@/i18n/config";
import type { ServiceView } from "@/lib/cms/view";
import { Modal } from "@/components/ui/modal";
import { isPlainClick, useHistoryModal } from "@/components/ui/use-history-modal";
import { ServiceDetail } from "./service-detail";

const OpenService = createContext<((slug: string, url: string) => boolean) | null>(null);

/**
 * Service cards open the service in a popup at the service's own address
 * (/{lang}/services/{slug}); Back closes it. Rendered by the pages that show
 * service cards (home, services).
 */
export function ServiceModalProvider({ services, locale, close: closeLabel, children }: { services: ServiceView[]; locale: Locale; close: string; children: React.ReactNode }) {
  const resolve = useCallback(
    (pathname: string) => {
      const m = splitLocale(pathname).path.match(/^\/services\/([^/]+)$/);
      return m ? services.find((s) => s.slug === decodeURIComponent(m[1])) : null;
    },
    [services],
  );
  const { open, show, close } = useHistoryModal({ resolve, listingUrl: localizeHref("/services", locale), restoreOnMount: true });
  const openSlug = useCallback(
    (slug: string, url: string) => {
      const service = services.find((s) => s.slug === slug);
      return service ? show(service, url) : false;
    },
    [services, show],
  );

  return (
    <OpenService.Provider value={openSlug}>
      {children}
      {open ? <ServiceModal service={open.item} closeLabel={closeLabel} onClose={close} /> : null}
    </OpenService.Provider>
  );
}

/** A real link to the service page; a plain click opens the popup instead. */
export function ServiceLink({ slug, href, onClick, ...props }: React.ComponentProps<typeof Link> & { slug: string; href: string }) {
  const open = useContext(OpenService);
  return (
    <Link
      {...props}
      href={href}
      aria-haspopup="dialog"
      onClick={(e) => {
        onClick?.(e);
        if (!open || !isPlainClick(e)) return;
        if (open(slug, href)) e.preventDefault();
      }}
    />
  );
}

function ServiceModal({ service, closeLabel, onClose }: { service: ServiceView; closeLabel: string; onClose: () => void }) {
  const titleId = useId();
  return (
    <Modal onClose={onClose} labelledBy={titleId} className="modal__dialog--article lg lg--paper">
      <button type="button" data-autofocus onClick={onClose} className="nav-square absolute top-4 z-20 !bg-ink-900/55 backdrop-blur-md" style={{ insetInlineEnd: "1rem" }} aria-label={closeLabel}>
        <X size={20} aria-hidden />
      </button>
      <div className="max-h-[min(92svh,980px)] overflow-y-auto overscroll-contain rounded-[inherit] p-3 sm:p-5">
        <ServiceDetail key={service.slug} service={service} titleId={titleId} eager />
      </div>
    </Modal>
  );
}
