import { storePageContent as foodBeverageStoreContent } from "@/app/food-and-beverage/store/storeContent";
import { storePageContent as parfumStoreContent } from "@/app/parfum/store/storeContent";
import { storePageContent as sportStoreContent } from "@/app/sport/store/storeContent";
import type { StoreCatalogProduct, StoreProduct } from "@/components/store/types";

function expandProductFormats(
  products: StoreProduct[],
  storeBasePath: string
): StoreCatalogProduct[] {
  return products.flatMap((product) => {
    const base: StoreCatalogProduct = {
      ...product,
      storeBasePath,
    };
    if (!product.formats || product.formats.length === 0) {
      return [base];
    }
    const formatProducts: StoreCatalogProduct[] = product.formats.map((f) => ({
      ...product,
      id: f.id,
      slug: f.slug,
      name: `${product.name} (${f.label})`,
      price: f.price,
      amountCents: f.amountCents,
      isDiscounted: Boolean(f.isDiscounted),
      inStock: Boolean(f.inStock),
      quantity: f.quantity ?? product.quantity,
      storeBasePath,
    }));
    return [base, ...formatProducts];
  });
}

export function getAllStoreProducts(
  lang: "it" | "en"
): StoreCatalogProduct[] {
  return [
    ...expandProductFormats(
      foodBeverageStoreContent[lang].products,
      "/food-and-beverage/store"
    ),
    ...expandProductFormats(sportStoreContent[lang].products, "/sport/store"),
    ...expandProductFormats(parfumStoreContent[lang].products, "/parfum/store"),
  ];
}

/**
 * Aggiorna i prodotti del catalogo carrello/checkout (inclusi i formati espansi)
 * con immagini, disponibilità e prezzi provenienti dai prodotti live OpenCart.
 */
export function mergeLiveProductsIntoCatalog(
  baseProducts: StoreCatalogProduct[],
  liveProducts?: StoreProduct[] | null,
  extraStoreBasePath?: string
): StoreCatalogProduct[] {
  if (!liveProducts || liveProducts.length === 0) {
    return baseProducts;
  }

  const matchedLiveSlugs = new Set<string>();

  const mergedBase = baseProducts.map((baseItem) => {
    const match = liveProducts.find(
      (lp) =>
        lp.slug === baseItem.slug ||
        lp.id === baseItem.id ||
        lp.formats?.some(
          (f) => f.slug === baseItem.slug || f.id === baseItem.id
        ) ||
        baseItem.id.startsWith(`${lp.id}-`) ||
        baseItem.slug.startsWith(`${lp.slug}-`)
    );
    if (!match) return baseItem;

    matchedLiveSlugs.add(match.slug);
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

    return {
      ...baseItem,
      imageSrc: match.imageSrc || baseItem.imageSrc,
      price: nextPrice,
      amountCents: nextAmountCents,
      inStock: matchedFormat?.inStock ?? match.inStock ?? baseItem.inStock,
      quantity: matchedFormat?.quantity ?? match.quantity ?? baseItem.quantity,
    };
  });

  if (!extraStoreBasePath) {
    return mergedBase;
  }

  const extraLive = liveProducts.filter((lp) => !matchedLiveSlugs.has(lp.slug));
  if (extraLive.length === 0) {
    return mergedBase;
  }

  return [
    ...mergedBase,
    ...expandProductFormats(extraLive, extraStoreBasePath),
  ];
}
