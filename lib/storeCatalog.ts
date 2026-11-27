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
