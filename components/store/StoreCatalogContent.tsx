"use client";

import { useMemo } from "react";
import StoreCartDropdown from "@/components/store/StoreCartDropdown";
import StoreProductGrid from "@/components/store/StoreProductGrid";
import CompactHeader from "@/components/UI/CompactHeader";
import { useResetScrollOnMount } from "@/hooks/useResetScrollOnMount";
import {
  resolveOpenCartCategoryFromStorePath,
  useLiveOpenCartProducts,
} from "@/hooks/useLiveOpenCartProducts";
import { useSiteLanguage } from "@/hooks/useSiteLanguage";
import {
  getAllStoreProducts,
  mergeLiveProductsIntoCatalog,
} from "@/lib/storeCatalog";
import type { StoreContentByLanguage, StoreProduct } from "./types";

type StoreCatalogContentProps = {
  contentByLanguage: StoreContentByLanguage;
  storeBasePath: string;
  liveProducts?: StoreProduct[] | null;
};

function mergeFormats(
  localFormats: StoreProduct["formats"],
  liveFormats: StoreProduct["formats"]
) {
  if (!liveFormats || liveFormats.length === 0) return localFormats;
  if (!localFormats || localFormats.length === 0) return liveFormats;

  return localFormats.map((lf) => {
    const normLabel = lf.label.replace(/\s+/g, "").toLowerCase();
    const matchFmt = liveFormats.find(
      (inf) => inf.label.replace(/\s+/g, "").toLowerCase() === normLabel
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
  });
}

function resolveDisplayPrice(
  product: StoreProduct,
  lang: "it" | "en"
): { price: string; amountCents: number } {
  if (product.amountCents > 0) {
    return { price: product.price, amountCents: product.amountCents };
  }
  const pricedFormats = (product.formats ?? []).filter(
    (f) => f.amountCents > 0
  );
  if (pricedFormats.length > 0) {
    const minFmt = pricedFormats.reduce((min, cur) =>
      cur.amountCents < min.amountCents ? cur : min
    );
    const prefix = lang === "it" ? "Da " : "From ";
    return {
      price: `${prefix}${minFmt.price}`,
      amountCents: minFmt.amountCents,
    };
  }
  return { price: product.price, amountCents: product.amountCents };
}

export default function StoreCatalogContent({
  contentByLanguage,
  storeBasePath,
  liveProducts: initialLiveProducts,
}: StoreCatalogContentProps) {
  const { lang, toggleLang } = useSiteLanguage();
  const content = contentByLanguage[lang];
  const storeCategory = resolveOpenCartCategoryFromStorePath(storeBasePath);
  const liveProducts = useLiveOpenCartProducts(
    storeCategory,
    initialLiveProducts,
    lang
  );
  const products = useMemo(() => {
    if (!liveProducts || liveProducts.length === 0) {
      return content.products;
    }
    const matchedLiveSlugs = new Set<string>();
    const mergedLocal = content.products.map((localProd) => {
      const match = liveProducts.find(
        (lp) => lp.slug === localProd.slug || lp.id === localProd.id
      );
      if (!match) return localProd;
      matchedLiveSlugs.add(match.slug);
      const mergedFormats = mergeFormats(localProd.formats, match.formats);
      const hasAvailableFormat = Boolean(
        mergedFormats?.some((f) => f.inStock !== false && f.amountCents > 0)
      );
      const mergedBase: StoreProduct = {
        ...localProd,
        price: match.price,
        amountCents: match.amountCents,
        quantity: match.quantity,
        inStock:
          mergedFormats && mergedFormats.length > 0
            ? match.inStock !== false && hasAvailableFormat
            : match.inStock,
        imageSrc: match.imageSrc || localProd.imageSrc,
        formats: mergedFormats,
      };
      const resolved = resolveDisplayPrice(mergedBase, lang);
      return {
        ...mergedBase,
        price: resolved.price,
        amountCents: resolved.amountCents,
      };
    });
    const extraLive = liveProducts
      .filter((lp) => !matchedLiveSlugs.has(lp.slug))
      .map((lp) => {
        const resolved = resolveDisplayPrice(lp, lang);
        return {
          ...lp,
          price: resolved.price,
          amountCents: resolved.amountCents,
        };
      });
    return [...mergedLocal, ...extraLive];
  }, [content.products, lang, liveProducts]);

  const categories = useMemo(() => {
    if (content.categories.length > 0) {
      return content.categories;
    }
    return Array.from(
      new Set(
        products
          .map((product) => product.category?.trim())
          .filter((category): category is string => Boolean(category))
      )
    );
  }, [content.categories, products]);

  const cartProducts = useMemo(() => {
    return mergeLiveProductsIntoCatalog(
      getAllStoreProducts(lang),
      liveProducts,
      storeBasePath
    );
  }, [lang, liveProducts, storeBasePath]);

  useResetScrollOnMount();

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

      <section className="px-3.5 pb-14 pt-24 sm:px-5 sm:pb-16 sm:pt-28 md:px-8 md:pb-20 md:pt-32 xl:px-14 xl:pb-24 xl:pt-36">
        <div className="mx-auto max-w-7xl">
          <StoreProductGrid
            anchorId="catalogo"
            productBasePath={storeBasePath}
            allLabel={content.allProductsLabel}
            discountsLabel={content.discountsLabel}
            resultsLabel={content.resultsLabel}
            emptyLabel={content.emptyLabel}
            addToCartLabel={content.addToCartLabel}
            addedToCartLabel={content.addedToCartLabel}
            openProductLabel={content.openProductLabel}
            chooseFormatLabel={content.chooseFormatLabel}
            outOfStockLabel={lang === "it" ? "Non disponibile" : "Out of stock"}
            comingSoonLabel={lang === "it" ? "In arrivo" : "Coming soon"}
            sortLabel={content.sortLabel}
            filterLabel={content.filterLabel}
            sortOptions={content.sortOptions}
            categories={categories}
            products={products}
          />
        </div>
      </section>
    </main>
  );
}
