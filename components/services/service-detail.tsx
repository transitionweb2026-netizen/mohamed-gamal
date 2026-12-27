import Image from "next/image";
import { Check } from "lucide-react";
import type { ServiceView } from "@/lib/cms/view";
import { Icon } from "@/components/ui/icon";

/**
 * A service's detail content, shared by its standalone page
 * (app/[lang]/services/[slug]) and the popup that opens from service cards,
 * so both always show the same thing.
 */
export function ServiceDetail({ service, titleId, as: Heading = "h2", eager = false }: { service: ServiceView; titleId?: string; as?: "h1" | "h2"; eager?: boolean }) {
  const img = service.image;
  return (
    <div className="grid gap-6 md:grid-cols-[0.95fr_1.05fr] md:items-center md:gap-8">
      <div className="img-frame relative aspect-[4/3] rounded-[22px] md:aspect-[4/5]">
        {img ? (
          <Image
            src={img.src}
            alt={img.alt}
            fill
            loading={eager ? "eager" : undefined}
            sizes="(min-width: 768px) 440px, 100vw"
            className="object-cover"
            style={img.position ? { objectPosition: img.position } : undefined}
          />
        ) : null}
      </div>
      <div className="px-2 pb-2 md:px-0 md:pe-4">
        <span className="icon-tile icon-tile--lg icon-tile--ink">
          <Icon name={service.icon} size={26} />
        </span>
        <Heading id={titleId} className="mt-5 text-[clamp(1.5rem,3vw,2.1rem)] font-bold leading-tight">
          {service.title}
        </Heading>
        <p className="lead mt-3">{service.summary}</p>
        {service.points.length ? (
          <ul className="mt-6 space-y-3 border-t border-aqua-500/25 pt-6">
            {service.points.map((p) => (
              <li key={p} className="flex items-center gap-3">
                <span className="grid h-6 w-6 flex-none place-items-center rounded-md bg-aqua-100 text-aqua-700 shadow-[inset_0_0_0_1px_rgb(73_217_244/0.6)]">
                  <Check size={14} strokeWidth={3} aria-hidden />
                </span>
                {p}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
