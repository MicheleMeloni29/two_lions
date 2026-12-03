"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type StoreProductImageProps = {
  src: string;
  fallbackSrc?: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  containerClassName?: string;
};

/**
 * Renderizza l'immagine prodotto a pieno riquadro 1:1 (object-cover, senza bordi bianchi).
 * Per gli scontorni PNG trasparenti della linea Sport applica lo sfondo studio tenue blu-ardesia.
 */
export default function StoreProductImage({
  src,
  fallbackSrc,
  alt,
  sizes,
  priority = false,
  className,
  containerClassName,
}: StoreProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolvedSrc =
    failedSrc === src && fallbackSrc && fallbackSrc !== src ? fallbackSrc : src;
  const isStudioCutout = resolvedSrc.includes("/Breda2026_Merch/");

  return (
    <div
      className={cn(
        "relative aspect-square w-full overflow-hidden",
        isStudioCutout
          ? "bg-[radial-gradient(circle_at_center,#f7f8fc_0%,#eef1f7_100%)]"
          : "bg-neutral-100",
        containerClassName
      )}
    >
      <Image
        src={resolvedSrc}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        onError={() => {
          if (fallbackSrc && fallbackSrc !== resolvedSrc) {
            setFailedSrc(src);
          }
        }}
        className={cn("object-cover", className)}
      />
    </div>
  );
}
