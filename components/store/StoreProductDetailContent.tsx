"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCartButton from "@/components/store/AddToCartButton";
import StoreCartDropdown from "@/components/store/StoreCartDropdown";
import CompactHeader from "@/components/UI/CompactHeader";
import { useResetScrollOnMount } from "@/hooks/useResetScrollOnMount";
import { useSiteLanguage } from "@/hooks/useSiteLanguage";
import { getAllStoreProducts } from "@/lib/storeCatalog";
import { cn } from "@/lib/utils";
import type { StoreContentByLanguage, StoreProduct } from "./types";

type StoreProductDetailContentProps = {
  slug: string;
  contentByLanguage: StoreContentByLanguage;
  storeBasePath: string;
  initialProduct?: StoreProduct | null;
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
}: StoreProductDetailContentProps) {
  const { lang, toggleLang } = useSiteLanguage();
  const content = contentByLanguage[lang];
  const localizedProduct = findLocalizedProduct(content.products, slug);

  const product = localizedProduct
    ? {
        ...localizedProduct,
        ...(initialProduct
          ? {
              price: initialProduct.price,
              amountCents: initialProduct.amountCents,
              quantity: initialProduct.quantity,
              inStock: initialProduct.inStock,
              imageSrc: initialProduct.imageSrc || localizedProduct.imageSrc,
              formats:
                initialProduct.formats && initialProduct.formats.length > 0
                  ? localizedProduct.formats?.map((lf) => {
                      const normLabel = lf.label.replace(/\s+/g, "").toLowerCase();
                      const matchFmt = initialProduct.formats?.find(
                        (inf) =>
                          inf.label.replace(/\s+/g, "").toLowerCase() ===
                          normLabel
                      );
                      return matchFmt
                        ? {
                            ...lf,
                            price: matchFmt.price || lf.price,
                            amountCents: matchFmt.amountCents ?? lf.amountCents,
                            inStock: matchFmt.inStock ?? lf.inStock,
                            quantity: matchFmt.quantity ?? lf.quantity,
                          }
                        : lf;
                    }) || initialProduct.formats
                  : localizedProduct.formats,
            }
          : {}),
      }
    : initialProduct;

  const defaultFormatSlug = useMemo(() => {
    if (!product?.formats || product.formats.length === 0) return slug;
    const exactMatch = product.formats.find((f) => f.slug === slug);
    if (exactMatch) return exactMatch.slug;
    const format50 = product.formats.find((f) => f.slug.includes("50ml"));
    return format50 ? format50.slug : product.formats[0].slug;
  }, [product, slug]);

  const [selectedFormatSlug, setSelectedFormatSlug] =
    useState<string>(defaultFormatSlug);

  const activeFormat = useMemo(() => {
    return (
      product?.formats?.find((f) => f.slug === selectedFormatSlug) ||
      product?.formats?.[0] ||
      null
    );
  }, [product, selectedFormatSlug]);

  const currentPrice = activeFormat
    ? activeFormat.price
    : (product?.price ?? "00,00€");
  const currentAmountCents = activeFormat
    ? activeFormat.amountCents
    : (product?.amountCents ?? 0);
  const currentInStock = activeFormat
    ? (activeFormat.inStock ?? false)
    : (product?.inStock ?? false);
  const cartSlug = activeFormat ? activeFormat.slug : (product?.slug ?? slug);

  const cartProducts = useMemo(() => {
    const base = getAllStoreProducts(lang);
    if (!initialProduct) return base;
    const initialWithBase = { ...initialProduct, storeBasePath };
    return [
      ...base.filter((p) => p.slug !== initialProduct.slug),
      initialWithBase,
    ];
  }, [lang, initialProduct, storeBasePath]);

  useResetScrollOnMount();

  if (!product) {
    notFound();
  }

  const isParfum = storeBasePath.includes("parfum");
  const isFoodBeverage = storeBasePath.includes("food-and-beverage");

  const imageBadge = isParfum
    ? "Eau de Parfum"
    : isFoodBeverage
      ? lang === "it"
        ? "Birra Artigianale"
        : "Craft Beer"
      : product.category;

  const eyebrowLabel = isParfum
    ? "Two Lions • Haute Parfumerie"
    : isFoodBeverage
      ? "Two Lions • Food & Beverage"
      : "Two Lions • Sport Collection";

  const craftBadgeTitle =
    lang === "it" ? "Made in Italy" : "Italian Craft";
  const craftBadgeSubtitle = isParfum
    ? lang === "it"
      ? "Essenze Pregiate"
      : "Haute Parfumerie"
    : isFoodBeverage
      ? lang === "it"
        ? "Filiera Sarda"
        : "Sardinian Craft"
      : lang === "it"
        ? "Qualità Ufficiale"
        : "Official Gear";

  const priceSubcaption = isParfum
    ? lang === "it"
      ? "IVA inclusa • Confezione Luxury Two Lions"
      : "VAT included • Luxury Two Lions Box"
    : isFoodBeverage
      ? lang === "it"
        ? "IVA inclusa • Birra Artigianale Non Filtrata"
        : "VAT included • Unfiltered Craft Beer"
      : lang === "it"
        ? "IVA inclusa"
        : "VAT included";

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

      <section className="px-3.5 pb-16 pt-24 sm:px-6 sm:pb-20 sm:pt-28 md:px-8 md:pb-24 md:pt-32 xl:px-14 xl:pb-28 xl:pt-36">
        <div className="mx-auto max-w-7xl">
          {/* Pulsante Torna allo Store per Mobile */}
          <div className="mb-5 xl:hidden">
            <Link
              href={storeBasePath}
              className="inline-flex w-fit items-center gap-2.5 border border-[color:var(--color-primary)]/15 bg-white px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[color:var(--color-primary)] transition hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary)] hover:text-white"
            >
              <span aria-hidden="true">&larr;</span>
              <span>{content.backToStoreLabel}</span>
            </Link>
          </div>

          <div className="grid gap-8 lg:gap-10 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] xl:items-start">
            {/* COLONNA SINISTRA: Foto del Prodotto (Sticky su desktop) */}
            <div className="space-y-4 xl:sticky xl:top-32">
              <div className="relative overflow-hidden border border-[color:var(--color-primary)]/10 bg-gradient-to-b from-neutral-50/70 to-white p-5 shadow-[0_20px_60px_rgba(31,39,92,0.06)] sm:p-8">
                {/* Badge categoria */}
                <div className="absolute left-4 top-4 z-10">
                  <span className="inline-block border border-[color:var(--color-primary)]/15 bg-white/95 px-3 py-1.5 text-[9px] font-medium uppercase tracking-[0.25em] text-[color:var(--color-primary)] shadow-xs backdrop-blur-xs">
                    {imageBadge}
                  </span>
                </div>

                {/* Immagine Flacone / Bottiglia */}
                <div className="relative mx-auto flex aspect-square w-full max-w-[26rem] items-center justify-center sm:aspect-[4/5]">
                  <Image
                    src={product.imageSrc}
                    alt={product.imageAlt}
                    fill
                    priority
                    sizes="(min-width: 1280px) 42vw, (min-width: 640px) 70vw, 100vw"
                    className="object-contain p-3 transition-transform duration-700 hover:scale-[1.03] sm:p-6"
                  />
                </div>
              </div>

              {/* Garanzie e Valori Two Lions */}
              <div className="grid grid-cols-3 gap-2 border border-[color:var(--color-primary)]/10 bg-neutral-50/50 p-3 text-center sm:p-4">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[color:var(--color-primary)] sm:text-[11px]">
                    {lang === "it" ? "100% Autentico" : "100% Authentic"}
                  </p>
                  <p className="text-[9px] text-[color:var(--color-secondary)]">
                    {lang === "it" ? "Two Lions Original" : "Original Craft"}
                  </p>
                </div>
                <div className="space-y-0.5 border-x border-[color:var(--color-primary)]/10">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[color:var(--color-primary)] sm:text-[11px]">
                    {craftBadgeTitle}
                  </p>
                  <p className="text-[9px] text-[color:var(--color-secondary)]">
                    {craftBadgeSubtitle}
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[color:var(--color-primary)] sm:text-[11px]">
                    {lang === "it" ? "Spedizione Rapida" : "Fast Delivery"}
                  </p>
                  <p className="text-[9px] text-[color:var(--color-secondary)]">
                    {lang === "it" ? "Corriere Espresso" : "Express Courier"}
                  </p>
                </div>
              </div>
            </div>

            {/* COLONNA DESTRA: Dettagli, Formati, Acquisto e Descrizione COMPLETA */}
            <div className="space-y-6 border border-[color:var(--color-primary)]/10 bg-white p-6 shadow-[0_24px_70px_rgba(31,39,92,0.08)] sm:space-y-7 sm:p-8 md:p-10">
              {/* Pulsante Torna allo Store Desktop */}
              <Link
                href={storeBasePath}
                className="hidden w-fit items-center gap-3 border border-[color:var(--color-primary)]/15 bg-white px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[color:var(--color-primary)] transition hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary)] hover:text-white xl:inline-flex"
              >
                <span aria-hidden="true">&larr;</span>
                <span>{content.backToStoreLabel}</span>
              </Link>

              {/* Titolo e Intestazione Prodotto */}
              <div className="space-y-3">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.3em] text-[color:var(--color-thirdary)] sm:text-[11px]">
                  {eyebrowLabel}
                </span>
                <h1 className="font-change-serif-bold text-[1.85rem] uppercase leading-[1.02] tracking-[0.015em] text-[color:var(--color-primary)] sm:text-[2.6rem] md:text-[3.2rem]">
                  {product.name}
                </h1>

                {/* Badge caratteristiche principali (Famiglia/Genere oppure Stile/Alc/IBU) */}
                {badges.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {badges.map((badge) => (
                      <span
                        key={badge}
                        className="inline-flex items-center border border-[color:var(--color-primary)]/15 bg-neutral-50 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[color:var(--color-primary)] sm:text-[11px]"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                )}

                {/* Prezzo in evidenza */}
                <div className="pt-2">
                  <p className="font-change-serif-bold text-2xl tracking-tight text-[color:var(--color-primary)] sm:text-3xl">
                    {currentPrice}
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[color:var(--color-secondary)]/80">
                    {priceSubcaption}
                  </p>
                </div>

                {/* Descrizione Breve Introduttiva */}
                <p className="pt-1 text-[14px] leading-relaxed text-[color:var(--color-secondary)] sm:text-[15px]">
                  {product.shortDescription}
                </p>
              </div>

              {/* SELEZIONE FORMATI (es. 50 ml / 10 ml oppure 33 cl / 50 cl) */}
              {product.formats && product.formats.length > 1 && (
                <div className="space-y-3 border-y border-[color:var(--color-primary)]/10 py-5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[color:var(--color-thirdary)]">
                      {content.formatLabel ||
                        (lang === "it" ? "Seleziona Formato" : "Select Size")}
                    </p>
                    {activeFormat && (
                      <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[color:var(--color-primary)]">
                        {lang === "it" ? "Scelto:" : "Selected:"}{" "}
                        <strong className="font-semibold">
                          {activeFormat.label}
                        </strong>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
                    {product.formats.map((format) => {
                      const isSelected = activeFormat?.slug === format.slug;
                      return (
                        <button
                          key={format.slug}
                          type="button"
                          onClick={() => setSelectedFormatSlug(format.slug)}
                          className={cn(
                            "flex cursor-pointer flex-col items-center justify-center border px-6 py-3.5 text-center transition-all duration-300 sm:min-w-[8.5rem]",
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
                </div>
              )}

              {/* AZIONE DI ACQUISTO (Pulsante Carrello) */}
              <div className="space-y-2 pt-1">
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
                  className="w-full sm:w-fit sm:min-w-[16rem]"
                />
                {currentInStock === false && (
                  <p className="text-[11px] tracking-wider text-amber-700">
                    {lang === "it"
                      ? "Disponibile su ordinazione o in arrivo a breve."
                      : "Available on backorder or restocking soon."}
                  </p>
                )}
              </div>

              {/* DESCRIZIONE COMPLETA & SCHEDA TECNICA STRUTTURATA */}
              <div className="space-y-5 border-t border-[color:var(--color-primary)]/10 pt-6">
                <div className="flex items-center gap-2">
                  <div className="h-px w-6 bg-[color:var(--color-thirdary)]" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[color:var(--color-thirdary)] sm:text-[12px]">
                    {content.detailLabel ||
                      (lang === "it"
                        ? "Descrizione Completa"
                        : "Full Description")}
                  </p>
                </div>

                {/* Paragrafi del racconto prodotto */}
                <div className="space-y-3.5">
                  {storyParagraphs.map((paragraph: string, idx: number) => (
                    <p
                      key={`${product.slug}-story-${idx}`}
                      className="text-[13px] font-normal leading-relaxed text-[color:var(--color-secondary)] sm:text-[14px] md:text-[15px]"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                {/* SCHEDA TECNICA A 3 COLONNE (Piramide Olfattiva o Scheda Birra) */}
                {specCards.length > 0 && (
                  <div className="mt-6 space-y-3 rounded-none border border-[color:var(--color-primary)]/10 bg-neutral-50/60 p-4 sm:p-5">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.25em] text-[color:var(--color-primary)] sm:text-[11px]">
                      {specSectionTitle}
                    </span>

                    <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                      {specCards.map((card) => (
                        <div
                          key={card.title}
                          className="space-y-1 border border-[color:var(--color-primary)]/10 bg-white p-3.5 shadow-2xs"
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
