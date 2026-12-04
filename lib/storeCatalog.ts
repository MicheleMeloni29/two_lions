import { storePageContent as foodBeverageStoreContent } from "@/app/food-and-beverage/store/storeContent";
import { storePageContent as parfumStoreContent } from "@/app/parfum/store/storeContent";
import { storePageContent as sportStoreContent } from "@/app/sport/store/storeContent";
import type {
  StoreCatalogProduct,
  StoreProduct,
  StoreProductFormat,
} from "@/components/store/types";

export function localizeFormatOrPackLabel(
  label: string,
  lang: "it" | "en"
): string {
  if (lang === "it") return label;
  return label
    .replace(/\bbottiglie\b/gi, "bottles")
    .replace(/\bbottiglia\b/gi, "bottle")
    .replace(/\bconfezione\b/gi, "pack");
}

function buildCatalogFormatItem(
  product: StoreProduct,
  f: StoreProductFormat,
  storeBasePath: string,
  lang?: "it" | "en"
): StoreCatalogProduct {
  const displayLabel = lang
    ? localizeFormatOrPackLabel(f.label, lang)
    : f.label;
  const resolvedEan = f.ean?.trim() || product.ean?.trim() || undefined;
  return {
    ...product,
    id: f.id,
    code: f.code ?? product.code ?? f.id,
    ...(resolvedEan ? { ean: resolvedEan } : {}),
    slug: f.slug,
    name: `${product.name} (${displayLabel})`,
    imageSrc: f.imageSrc || product.imageSrc,
    fallbackImageSrc: f.fallbackImageSrc || product.fallbackImageSrc,
    price: f.price,
    amountCents: f.amountCents,
    isDiscounted: Boolean(f.isDiscounted),
    inStock: Boolean(f.inStock),
    quantity: f.quantity ?? product.quantity,
    storeBasePath,
  };
}

function expandProductFormats(
  products: StoreProduct[],
  storeBasePath: string,
  lang?: "it" | "en"
): StoreCatalogProduct[] {
  return products.flatMap((product) => {
    const base: StoreCatalogProduct = {
      ...product,
      code: product.code ?? product.id,
      storeBasePath,
    };
    if (!product.formats || product.formats.length === 0) {
      return [base];
    }
    const formatProducts = product.formats.map((f) =>
      buildCatalogFormatItem(product, f, storeBasePath, lang)
    );
    return [base, ...formatProducts];
  });
}

export function getAllStoreProducts(
  lang: "it" | "en"
): StoreCatalogProduct[] {
  return [
    ...expandProductFormats(
      foodBeverageStoreContent[lang].products,
      "/food-and-beverage/store",
      lang
    ),
    ...expandProductFormats(
      sportStoreContent[lang].products,
      "/sport/store",
      lang
    ),
    ...expandProductFormats(
      parfumStoreContent[lang].products,
      "/parfum/store",
      lang
    ),
  ];
}

/**
 * Aggiorna i prodotti del catalogo carrello/checkout (inclusi i formati espansi
 * e le eventuali varianti pack/codice aggiunte su OpenCart).
 */
export function mergeLiveProductsIntoCatalog(
  baseProducts: StoreCatalogProduct[],
  liveProducts?: StoreProduct[] | null,
  extraStoreBasePath?: string,
  lang?: "it" | "en"
): StoreCatalogProduct[] {
  if (!liveProducts || liveProducts.length === 0) {
    return baseProducts;
  }

  const matchedLiveSlugs = new Set<string>();
  const storePathByLiveSlug = new Map<string, string>();

  const mergedBase = baseProducts.map((baseItem) => {
    const match = liveProducts.find(
      (lp) =>
        lp.slug === baseItem.slug ||
        lp.id === baseItem.id ||
        lp.formats?.some(
          (f) => f.slug === baseItem.slug || f.id === baseItem.id
        ) ||
        (lp.id.length > 0 && baseItem.id.startsWith(`${lp.id}-`)) ||
        (lp.slug.length > 0 && baseItem.slug.startsWith(`${lp.slug}-`))
    );
    if (!match) return baseItem;

    matchedLiveSlugs.add(match.slug);
    if (!storePathByLiveSlug.has(match.slug)) {
      storePathByLiveSlug.set(match.slug, baseItem.storeBasePath);
    }

    const matchedFormat = match.formats?.find(
      (f) => f.slug === baseItem.slug || f.id === baseItem.id
    );
    const nextPrice =
      matchedFormat && matchedFormat.amountCents > 0
        ? matchedFormat.price
        : match.slug === baseItem.slug && match.amountCents > 0
          ? match.price
          : baseItem.price;
    const nextAmountCents =
      matchedFormat && matchedFormat.amountCents > 0
        ? matchedFormat.amountCents
        : match.slug === baseItem.slug && match.amountCents > 0
          ? match.amountCents
          : baseItem.amountCents;

    const resolvedEan =
      matchedFormat?.ean?.trim() ||
      (match.slug === baseItem.slug ? match.ean?.trim() : undefined) ||
      baseItem.ean?.trim() ||
      match.ean?.trim() ||
      undefined;

    return {
      ...baseItem,
      code:
        matchedFormat?.code ??
        match.code ??
        baseItem.code ??
        matchedFormat?.id ??
        baseItem.id,
      ...(resolvedEan ? { ean: resolvedEan } : {}),
      imageSrc: matchedFormat?.imageSrc || match.imageSrc || baseItem.imageSrc,
      fallbackImageSrc: baseItem.imageSrc,
      price: nextPrice,
      amountCents: nextAmountCents,
      inStock: matchedFormat?.inStock ?? match.inStock ?? baseItem.inStock,
      quantity: matchedFormat?.quantity ?? match.quantity ?? baseItem.quantity,
    };
  });

  const existingSlugs = new Set(mergedBase.map((item) => item.slug));
  const additionalItems: StoreCatalogProduct[] = [];

  for (const lp of liveProducts) {
    const resolvedPath =
      storePathByLiveSlug.get(lp.slug) ?? extraStoreBasePath;
    if (!resolvedPath) continue;

    if (!matchedLiveSlugs.has(lp.slug)) {
      for (const expanded of expandProductFormats([lp], resolvedPath, lang)) {
        if (!existingSlugs.has(expanded.slug)) {
          existingSlugs.add(expanded.slug);
          additionalItems.push(expanded);
        }
      }
      continue;
    }

    if (lp.formats && lp.formats.length > 0) {
      for (const f of lp.formats) {
        if (!existingSlugs.has(f.slug)) {
          existingSlugs.add(f.slug);
          additionalItems.push(
            buildCatalogFormatItem(lp, f, resolvedPath, lang)
          );
        }
      }
    }
  }

  return [...mergedBase, ...additionalItems];
}
