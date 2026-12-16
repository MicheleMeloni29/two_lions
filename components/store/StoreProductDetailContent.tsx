"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCartButton from "@/components/store/AddToCartButton";
import StoreCartDropdown from "@/components/store/StoreCartDropdown";
import StoreProductImage from "@/components/store/StoreProductImage";
import CompactHeader from "@/components/UI/CompactHeader";
import { useResetScrollOnMount } from "@/hooks/useResetScrollOnMount";
import {
  resolveOpenCartCategoryFromStorePath,
  useLiveOpenCartProducts,
} from "@/hooks/useLiveOpenCartProducts";
import { useSiteLanguage } from "@/hooks/useSiteLanguage";
import {
  getAllStoreProducts,
  localizeFormatOrPackLabel,
  mergeLiveProductsIntoCatalog,
} from "@/lib/storeCatalog";
import { cn } from "@/lib/utils";
import type { StoreContentByLanguage, StoreProduct } from "./types";

type StoreProductDetailContentProps = {
  slug: string;
  contentByLanguage: StoreContentByLanguage;
  storeBasePath: string;
  initialProduct?: StoreProduct | null;
  liveProducts?: StoreProduct[] | null;
};

type SpecCard = {
  title: string;
  body: string;
};

function findLocalizedProduct(products: StoreProduct[], slug: string) {
  const s = slug.toLowerCase();
  const exact =
    products.find((item) => item.slug.toLowerCase() === s) ||
    products.find((item) =>
      item.formats?.some((f) => f.slug.toLowerCase() === s)
    );
  if (exact) return exact;

  // Alias retrocompatibili (profumi e twolions-birra-ipa -> twolions-birra-lpa)
  if (s.includes("twolions-birra-ipa")) {
    return products.find((item) => item.slug === "twolions-birra-lpa");
  }
  if (s.includes("femme")) {
    return products.find((item) => item.slug.includes("femme"));
  }
  if (s.includes("homme")) {
    return products.find((item) => item.slug.includes("homme"));
  }
  if (s.includes("unisex")) {
    return products.find((item) => item.slug.includes("unisex"));
  }
  if (s.includes("two-lions") && !s.includes("birra")) {
    return products.find((item) => item.slug.includes("two-lions"));
  }
  return undefined;
}

function parseProductDetails(paragraphs: string[], lang: "it" | "en") {
  const badges: string[] = [];
  let headNotes = "";
  let heartNotes = "";
  let baseNotes = "";

  let servingTemp = "";
  let glassware = "";
  let chefNote = "";
  let ingredients = "";
  let allergens = "";

  const storyParagraphs: string[] = [];

  for (const p of paragraphs) {
    const trimmed = p.trim();
    if (!trimmed) continue;

    if (/^(famiglia olfattiva|olfactory family)/i.test(trimmed)) {
      badges.push(trimmed);
    } else if (/^(genere|gender):/i.test(trimmed)) {
      badges.push(trimmed);
    } else if (/^33cl-50cl/i.test(trimmed)) {
      const alcMatch = trimmed.match(/ALC\.\s*[\d.,]+%\s*VOL\.?/i);
      if (alcMatch) badges.push(alcMatch[0].toUpperCase());
    } else if (/^(stile|style):/i.test(trimmed)) {
      badges.push(trimmed.replace(/^(stile|style):\s*/i, "").replace(/\.$/, ""));
    } else if (/^ibu\b/i.test(trimmed)) {
      const ibuMatch = trimmed.match(/:\s*(\d+)/);
      badges.push(ibuMatch ? `IBU ${ibuMatch[1]}` : trimmed.replace(/\.$/, ""));
    } else if (/note di testa|top notes/i.test(trimmed)) {
      headNotes = trimmed.replace(/^.*?(note di testa|top notes)[:\s-]*/i, "").trim();
    } else if (/note di cuore|heart notes/i.test(trimmed)) {
      heartNotes = trimmed.replace(/^.*?(note di cuore|heart notes)[:\s-]*/i, "").trim();
    } else if (/note di (fondo|base)|base notes/i.test(trimmed)) {
      baseNotes = trimmed.replace(/^.*?(note di (fondo|base)|base notes)[:\s-]*/i, "").trim();
    } else if (/^(temperatura di servizio|serving temperature):/i.test(trimmed)) {
      servingTemp = trimmed.replace(/^.*?:\s*/i, "").trim();
    } else if (/^(bicchiere(\s+di\s+servizio)?|glassware):/i.test(trimmed)) {
      glassware = trimmed.replace(/^.*?:\s*/i, "").trim();
    } else if (/^(consiglio dello chef|chef's recommendation):/i.test(trimmed)) {
      chefNote = trimmed.replace(/^.*?:\s*/i, "").trim();
    } else if (/^(ingredienti|ingredients):/i.test(trimmed)) {
      ingredients = trimmed.replace(/^.*?:\s*/i, "").trim();
    } else if (/^(allergeni|allergens):/i.test(trimmed)) {
      allergens = trimmed.replace(/^.*?:\s*/i, "").trim();
    } else if (/piramide olfattiva|olfactory pyramid|tags:/i.test(trimmed)) {
      // Intestazione gestita dal blocco strutturato
    } else {
      storyParagraphs.push(trimmed);
    }
  }

  const hasPyramid = Boolean(headNotes || heartNotes || baseNotes);
  const hasBeerSpecs = Boolean(
    servingTemp || glassware || chefNote || ingredients || allergens
  );

  let specSectionTitle = "";
  const specCards: SpecCard[] = [];

  if (hasPyramid) {
    specSectionTitle =
      lang === "it" ? "Piramide Olfattiva" : "Olfactory Pyramid";
    if (headNotes) {
      specCards.push({
        title: lang === "it" ? "Note di Testa" : "Top Notes",
        body: headNotes,
      });
    }
    if (heartNotes) {
      specCards.push({
        title: lang === "it" ? "Note di Cuore" : "Heart Notes",
        body: heartNotes,
      });
    }
    if (baseNotes) {
      specCards.push({
        title: lang === "it" ? "Note di Fondo" : "Base Notes",
        body: baseNotes,
      });
    }
  } else if (hasBeerSpecs) {
    specSectionTitle =
      lang === "it"
        ? "Scheda Degustazione & Servizio"
        : "Tasting & Serving Profile";
    if (servingTemp || glassware) {
      specCards.push({
        title: lang === "it" ? "Servizio & Bicchiere" : "Serving & Glassware",
        body: [servingTemp, glassware].filter(Boolean).join(" • "),
      });
    }
    if (chefNote) {
      specCards.push({
        title: lang === "it" ? "Consiglio dello Chef" : "Chef's Pairing",
        body: chefNote,
      });
    }
    if (ingredients || allergens) {
      specCards.push({
        title:
          lang === "it"
            ? "Ingredienti & Allergeni"
            : "Ingredients & Allergens",
        body: [ingredients, allergens].filter(Boolean).join(" "),
      });
    }
  }

  return {
    badges,
    specSectionTitle,
    specCards,
    storyParagraphs,
  };
}

export default function StoreProductDetailContent({
  slug,
  contentByLanguage,
  storeBasePath,
  initialProduct,
  liveProducts: initialLiveProducts,
}: StoreProductDetailContentProps) {
  const { lang, toggleLang } = useSiteLanguage();
  const content = contentByLanguage[lang];
  const storeCategory = resolveOpenCartCategoryFromStorePath(storeBasePath);
  const liveProducts = useLiveOpenCartProducts(
    storeCategory,
    initialLiveProducts,
    lang
  );
  const activeLiveProduct = useMemo(() => {
    if (!liveProducts || liveProducts.length === 0) {
      return initialProduct ?? null;
    }
    const found = findLocalizedProduct(liveProducts, slug);
    return found ?? initialProduct ?? null;
  }, [initialProduct, liveProducts, slug]);

  const localizedProduct = useMemo(() => {
    const activeMatch = findLocalizedProduct(content.products, slug);
    if (activeMatch) return activeMatch;
    if (activeLiveProduct && content.templateProducts) {
      return findLocalizedProduct(content.templateProducts, slug);
    }
    return undefined;
  }, [activeLiveProduct, content.products, content.templateProducts, slug]);

  const product = useMemo(() => {
    if (!localizedProduct) return activeLiveProduct;
    if (!activeLiveProduct) return localizedProduct;

    const mergedFormats =
      activeLiveProduct.formats && activeLiveProduct.formats.length > 0
        ? activeLiveProduct.formats.map((liveFmt) => {
            const normLiveSize = (liveFmt.sizeLabel || liveFmt.label)
              .replace(/\s+/g, "")
              .toLowerCase();
            const matchLocal =
              localizedProduct.formats?.find(
                (lf) => lf.slug === liveFmt.slug
              ) ||
              localizedProduct.formats?.find(
                (lf) =>
                  lf.label.replace(/\s+/g, "").toLowerCase() ===
                  liveFmt.label.replace(/\s+/g, "").toLowerCase()
              ) ||
              localizedProduct.formats?.find(
                (lf) =>
                  lf.label.replace(/\s+/g, "").toLowerCase() === normLiveSize
              );

            return {
              ...(matchLocal ?? {}),
              ...liveFmt,
              imageSrc: liveFmt.imageSrc || matchLocal?.imageSrc,
              fallbackImageSrc: matchLocal?.imageSrc ?? matchLocal?.fallbackImageSrc,
              ean: liveFmt.ean?.trim() || matchLocal?.ean?.trim() || undefined,
              price:
                liveFmt.price && liveFmt.price !== "00,00€"
                  ? liveFmt.price
                  : (matchLocal?.price ?? liveFmt.price),
              amountCents:
                liveFmt.amountCents > 0
                  ? liveFmt.amountCents
                  : (matchLocal?.amountCents ?? liveFmt.amountCents),
              inStock: liveFmt.inStock ?? matchLocal?.inStock,
              quantity: liveFmt.quantity ?? matchLocal?.quantity,
            };
          })
        : localizedProduct.formats;

    return {
      ...localizedProduct,
      code: activeLiveProduct.code ?? localizedProduct.code,
      ean: activeLiveProduct.ean?.trim() || localizedProduct.ean?.trim() || undefined,
      price: activeLiveProduct.price,
      amountCents: activeLiveProduct.amountCents,
      quantity: activeLiveProduct.quantity,
      inStock: activeLiveProduct.inStock,
      imageSrc: activeLiveProduct.imageSrc || localizedProduct.imageSrc,
      fallbackImageSrc: localizedProduct.imageSrc,
      formats: mergedFormats,
    };
  }, [activeLiveProduct, localizedProduct]);

  const defaultFormatSlug = useMemo(() => {
    if (!product?.formats || product.formats.length === 0) return slug;
    const exactMatch = product.formats.find((f) => f.slug === slug);
    if (exactMatch) return exactMatch.slug;
    const sizeMatch = product.formats.find((f) =>
      slug.toLowerCase().includes(`-${(f.sizeLabel || f.label).replace(/\s+/g, "").toLowerCase()}`)
    );
    if (sizeMatch) return sizeMatch.slug;
    const format50 = product.formats.find((f) => f.slug.includes("50ml"));
    return format50 ? format50.slug : product.formats[0].slug;
  }, [product, slug]);

  const [selectedFormatSlug, setSelectedFormatSlug] =
    useState<string>(defaultFormatSlug);

  const activeFormat = useMemo(() => {
    if (!product?.formats || product.formats.length === 0) return null;
    const exact = product.formats.find((f) => f.slug === selectedFormatSlug);
    if (exact) return exact;
    const bySize = product.formats.find((f) =>
      selectedFormatSlug
        .toLowerCase()
        .includes(`-${(f.sizeLabel || f.label).replace(/\s+/g, "").toLowerCase()}`)
    );
    return bySize || product.formats[0] || null;
  }, [product, selectedFormatSlug]);

  const hasPackOptions = useMemo(
    () => Boolean(product?.formats?.some((f) => Boolean(f.packLabel))),
    [product]
  );

  const sizeGroups = useMemo(() => {
    if (!product?.formats || product.formats.length === 0) return [];
    const groups: Array<{
      sizeLabel: string;
      formats: typeof product.formats;
      inStock: boolean;
    }> = [];
    for (const fmt of product.formats) {
      const sizeKey = fmt.sizeLabel || fmt.label;
      let existing = groups.find((g) => g.sizeLabel === sizeKey);
      if (!existing) {
        existing = { sizeLabel: sizeKey, formats: [], inStock: false };
        groups.push(existing);
      }
      existing.formats.push(fmt);
      if (fmt.inStock !== false && fmt.amountCents > 0) {
        existing.inStock = true;
      }
    }
    return groups;
  }, [product]);

  const activeSizeLabel = activeFormat?.sizeLabel || activeFormat?.label || "";
  const activeSizeFormats = useMemo(() => {
    if (!hasPackOptions) return product?.formats ?? [];
    return (
      sizeGroups.find((g) => g.sizeLabel === activeSizeLabel)?.formats ??
      sizeGroups[0]?.formats ??
      []
    );
  }, [activeSizeLabel, hasPackOptions, product, sizeGroups]);

  const currentPrice = activeFormat
    ? activeFormat.price
    : (product?.price ?? "00,00€");
  const currentImageSrc =
    activeFormat?.imageSrc || product?.imageSrc || "";
  const currentFallbackImageSrc =
    activeFormat?.fallbackImageSrc || product?.fallbackImageSrc;
  const currentAmountCents = activeFormat
    ? activeFormat.amountCents
    : (product?.amountCents ?? 0);
  const currentInStock = activeFormat
    ? (activeFormat.inStock ?? false)
    : (product?.inStock ?? false);
  const cartSlug = activeFormat ? activeFormat.slug : (product?.slug ?? slug);

  const cartProducts = useMemo(() => {
    const liveList =
      liveProducts && liveProducts.length > 0
        ? liveProducts
        : activeLiveProduct
          ? [activeLiveProduct]
          : null;
    return mergeLiveProductsIntoCatalog(
      getAllStoreProducts(lang),
      liveList,
      storeBasePath,
      lang
    );
  }, [lang, activeLiveProduct, liveProducts, storeBasePath]);

  useResetScrollOnMount();

  if (!product) {
    notFound();
  }

  const { badges, specSectionTitle, specCards, storyParagraphs } =
    parseProductDetails(product.fullDescription, lang);

  return (
    <main className="min-h-screen bg-white text-primary">
      <CompactHeader
        lang={lang}
        onToggleLang={toggleLang}
        accessory={
          <StoreCartDropdown
            lang={lang}
            products={cartProducts}
            checkoutHref={`${storeBasePath}/checkout`}
            labels={{
              cartTitle: content.cartTitle,
              emptyCartLabel: content.emptyCartLabel,
              checkoutLabel: content.checkoutLabel,
              quantityLabel: content.quantityLabel,
              totalLabel: content.totalLabel,
              cartAriaLabel: content.cartAriaLabel,
              removeFromCartLabel: content.removeFromCartLabel,
            }}
          />
        }
      />

      <section className="px-4 pb-14 pt-20 sm:px-6 sm:pb-20 sm:pt-24 md:px-8 md:pb-24 md:pt-28 xl:px-14 xl:pb-28 xl:pt-36">
        <div className="mx-auto max-w-7xl">
          {/* Mobile/Tablet (< xl): link discreto per tornare allo store */}
          <div className="mb-3 xl:hidden">
            <Link
              href={storeBasePath}
              className="inline-flex w-fit items-center gap-2 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-[color:var(--color-primary)]/75 transition hover:text-[color:var(--color-primary)]"
            >
              <span aria-hidden="true">&larr;</span>
              <span>{content.backToStoreLabel}</span>
            </Link>
          </div>

          <div className="grid gap-5 sm:gap-7 lg:gap-10 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] xl:items-start">
            {/* COLONNA SINISTRA: Foto del Prodotto (compatta sopra la piega su mobile, sticky su desktop) */}
            <div className="xl:sticky xl:top-32">
              <StoreProductImage
                src={currentImageSrc}
                fallbackSrc={currentFallbackImageSrc}
                alt={product.imageAlt}
                priority
                sizes="(min-width: 1280px) 42vw, (min-width: 640px) 70vw, 88vw"
                containerClassName="mx-auto max-w-[18.5rem] sm:max-w-[23rem] xl:max-w-none"
                className="transition-transform duration-700 hover:scale-[1.03]"
              />
            </div>

            {/* COLONNA DESTRA: Titolo, Prezzo, Formati, Acquisto e Descrizione */}
            <div className="space-y-5 bg-white pt-1 sm:space-y-6 xl:space-y-7 xl:border xl:border-[color:var(--color-primary)]/10 xl:p-10 xl:shadow-[0_24px_70px_rgba(31,39,92,0.08)]">
              {/* Pulsante Torna allo Store Desktop */}
              <Link
                href={storeBasePath}
                className="hidden w-fit items-center gap-3 border border-[color:var(--color-primary)]/15 bg-white px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[color:var(--color-primary)] transition hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary)] hover:text-white xl:inline-flex"
              >
                <span aria-hidden="true">&larr;</span>
                <span>{content.backToStoreLabel}</span>
              </Link>

              {/* Titolo, Prezzo e Badge (su mobile: Titolo -> Prezzo -> Badge compatti; su desktop: Titolo -> Badge -> Prezzo) */}
              <div className="flex flex-col gap-2.5 xl:gap-3">
                <h1 className="font-change-serif-bold text-[1.65rem] leading-[1.08] tracking-[0.015em] text-[color:var(--color-primary)] sm:text-[2.4rem] md:text-[2.8rem] xl:text-[3.2rem]">
                  {product.name}
                </h1>

                {badges.length > 0 && (
                  <div className="order-3 flex flex-wrap gap-1.5 pt-0.5 xl:order-2 xl:gap-2 xl:pt-1">
                    {badges.map((badge) => (
                      <span
                        key={badge}
                        className="inline-flex items-center border border-[color:var(--color-primary)]/15 bg-neutral-50 px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.13em] text-[color:var(--color-primary)] sm:px-2.5 sm:py-1 sm:text-[11px] sm:tracking-[0.15em]"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                )}

                <p className="font-change-serif-bold order-2 text-[1.55rem] leading-none tracking-tight text-[color:var(--color-thirdary)] sm:text-3xl xl:order-3 xl:pt-2 xl:text-[color:var(--color-primary)]">
                  {currentPrice}
                </p>
              </div>

              {/* Descrizione Breve Introduttiva su Desktop (prima dei formati) */}
              <p className="hidden text-[15px] leading-relaxed text-[color:var(--color-secondary)] xl:block">
                {product.shortDescription}
              </p>

              {/* SELEZIONE FORMATI (es. 50 ml / 10 ml oppure 33 cl / 50 cl) & CONFEZIONI */}
              {product.formats &&
                (product.formats.length > 1 || hasPackOptions) && (
                  <div className="space-y-4 border-y border-[color:var(--color-primary)]/10 py-4 xl:py-5">
                    <div className="space-y-2.5 xl:space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[color:var(--color-thirdary)] sm:text-[11px] sm:tracking-[0.22em]">
                          {content.formatLabel ||
                            (lang === "it"
                              ? "Seleziona Formato"
                              : "Select Size")}
                        </p>
                        {activeFormat && (
                          <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-[color:var(--color-primary)] sm:text-[11px] sm:tracking-[0.18em]">
                            {lang === "it" ? "Scelto:" : "Selected:"}{" "}
                            <strong className="font-semibold">
                              {localizeFormatOrPackLabel(
                                activeFormat.label,
                                lang
                              )}
                            </strong>
                          </span>
                        )}
                      </div>

                      {hasPackOptions ? (
                        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
                          {sizeGroups.map((group) => {
                            const isSelected =
                              group.sizeLabel === activeSizeLabel;
                            const firstAvailable =
                              group.formats.find(
                                (f) =>
                                  f.inStock !== false && f.amountCents > 0
                              ) ?? group.formats[0];
                            return (
                              <button
                                key={group.sizeLabel}
                                type="button"
                                onClick={() => {
                                  if (firstAvailable) {
                                    setSelectedFormatSlug(firstAvailable.slug);
                                  }
                                }}
                                className={cn(
                                  "flex cursor-pointer flex-col items-center justify-center border px-4 py-3 text-center transition-all duration-300 sm:min-w-[8.5rem] sm:px-6 sm:py-3.5",
                                  isSelected
                                    ? "border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-white shadow-md ring-1 ring-[color:var(--color-primary)]"
                                    : "border-[color:var(--color-primary)]/20 bg-white text-[color:var(--color-primary)] hover:border-[color:var(--color-thirdary)] hover:bg-neutral-50"
                                )}
                              >
                                <span className="text-xs font-semibold uppercase tracking-wider sm:text-sm">
                                  {group.sizeLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
                          {product.formats.map((format) => {
                            const isSelected =
                              activeFormat?.slug === format.slug;
                            return (
                              <button
                                key={format.slug}
                                type="button"
                                onClick={() =>
                                  setSelectedFormatSlug(format.slug)
                                }
                                className={cn(
                                  "flex cursor-pointer flex-col items-center justify-center border px-4 py-3 text-center transition-all duration-300 sm:min-w-[8.5rem] sm:px-6 sm:py-3.5",
                                  isSelected
                                    ? "border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-white shadow-md ring-1 ring-[color:var(--color-primary)]"
                                    : "border-[color:var(--color-primary)]/20 bg-white text-[color:var(--color-primary)] hover:border-[color:var(--color-thirdary)] hover:bg-neutral-50"
                                )}
                              >
                                <span className="text-xs font-semibold uppercase tracking-wider sm:text-sm">
                                  {format.label}
                                </span>
                                {format.price && format.price !== "00,00€" && (
                                  <span
                                    className={cn(
                                      "mt-0.5 text-[10px] tracking-wider",
                                      isSelected
                                        ? "text-amber-200"
                                        : "text-[color:var(--color-thirdary)]"
                                    )}
                                  >
                                    {format.price}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {hasPackOptions && activeSizeFormats.length > 0 && (
                      <div className="space-y-2.5 border-t border-[color:var(--color-primary)]/10 pt-3.5 xl:space-y-3 xl:pt-4">
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[color:var(--color-thirdary)] sm:text-[11px] sm:tracking-[0.22em]">
                          {lang === "it" ? "Confezione" : "Pack Size"}
                        </p>
                        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
                          {activeSizeFormats.map((format) => {
                            const isSelected =
                              activeFormat?.slug === format.slug;
                            const packDisplay = localizeFormatOrPackLabel(
                              format.packLabel || format.label,
                              lang
                            );
                            return (
                              <button
                                key={format.slug}
                                type="button"
                                onClick={() =>
                                  setSelectedFormatSlug(format.slug)
                                }
                                className={cn(
                                  "flex cursor-pointer flex-col items-center justify-center border px-4 py-3 text-center transition-all duration-300 sm:min-w-[8.5rem] sm:px-6 sm:py-3.5",
                                  isSelected
                                    ? "border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-white shadow-md ring-1 ring-[color:var(--color-primary)]"
                                    : "border-[color:var(--color-primary)]/20 bg-white text-[color:var(--color-primary)] hover:border-[color:var(--color-thirdary)] hover:bg-neutral-50"
                                )}
                              >
                                <span className="text-xs font-semibold uppercase tracking-wider sm:text-sm">
                                  {packDisplay}
                                </span>
                                {format.price && format.price !== "00,00€" && (
                                  <span
                                    className={cn(
                                      "mt-0.5 text-[10px] tracking-wider",
                                      isSelected
                                        ? "text-amber-200"
                                        : "text-[color:var(--color-thirdary)]"
                                    )}
                                  >
                                    {format.price}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              {/* AZIONE DI ACQUISTO (Pulsante Carrello) */}
              <div className="pt-0.5 xl:pt-1">
                <AddToCartButton
                  productSlug={cartSlug}
                  idleLabel={content.addToCartLabel}
                  addedLabel={content.addedToCartLabel}
                  disabled={currentInStock === false || currentAmountCents === 0}
                  outOfStockLabel={
                    currentInStock === false
                      ? lang === "it"
                        ? "Non disponibile"
                        : "Out of stock"
                      : lang === "it"
                        ? "In arrivo"
                        : "Coming soon"
                  }
                  className="w-full py-3.5 text-[11px] tracking-[0.2em] sm:w-fit sm:min-w-[16rem] sm:py-3"
                />
              </div>

              {/* DESCRIZIONE COMPLETA & SCHEDA TECNICA STRUTTURATA */}
              <div className="space-y-4 border-t border-[color:var(--color-primary)]/10 pt-5 xl:space-y-5 xl:pt-6">
                <div className="flex items-center gap-2">
                  <div className="h-px w-6 bg-[color:var(--color-thirdary)]" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[color:var(--color-thirdary)] sm:text-[12px]">
                    {content.detailLabel ||
                      (lang === "it"
                        ? "Descrizione Completa"
                        : "Full Description")}
                  </p>
                </div>

                {/* Descrizione breve su Mobile/Tablet (< xl), subito dopo Acquista */}
                {product.shortDescription && (
                  <p className="text-[13.5px] font-medium leading-relaxed text-[color:var(--color-primary)] sm:text-[14.5px] xl:hidden">
                    {product.shortDescription}
                  </p>
                )}

                {/* Paragrafi del racconto prodotto */}
                <div className="space-y-3 xl:space-y-3.5">
                  {storyParagraphs.map((paragraph: string, idx: number) => (
                    <p
                      key={`${product.slug}-story-${idx}`}
                      className="text-[13px] font-normal leading-relaxed text-[color:var(--color-secondary)] sm:text-[14px] md:text-[15px]"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                {/* SCHEDA TECNICA (pulita su mobile, box su desktop) */}
                {specCards.length > 0 && (
                  <div className="mt-4 space-y-2.5 border-t border-[color:var(--color-primary)]/10 pt-4 xl:mt-6 xl:space-y-3 xl:border xl:bg-neutral-50/60 xl:p-5">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.25em] text-[color:var(--color-primary)] sm:text-[11px]">
                      {specSectionTitle}
                    </span>

                    <div className="divide-y divide-[color:var(--color-primary)]/10 sm:grid sm:grid-cols-3 sm:gap-3 sm:divide-y-0 sm:pt-1">
                      {specCards.map((card) => (
                        <div
                          key={card.title}
                          className="space-y-1 py-2.5 first:pt-1 last:pb-0 sm:border sm:border-[color:var(--color-primary)]/10 sm:bg-white sm:p-3.5 sm:shadow-2xs"
                        >
                          <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[color:var(--color-thirdary)]">
                            {card.title}
                          </span>
                          <p className="text-xs font-medium leading-relaxed text-[color:var(--color-primary)] sm:text-[13px]">
                            {card.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
