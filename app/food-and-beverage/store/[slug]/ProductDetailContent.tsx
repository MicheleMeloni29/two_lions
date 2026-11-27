"use client";

import StoreProductDetailContent from "@/components/store/StoreProductDetailContent";
import type { StoreProduct } from "@/components/store/types";
import { storePageContent } from "../storeContent";

type ProductDetailContentProps = {
  slug: string;
  initialProduct?: StoreProduct | null;
  liveProducts?: StoreProduct[] | null;
};

export default function ProductDetailContent({
  slug,
  initialProduct,
  liveProducts,
}: ProductDetailContentProps) {
  return (
    <StoreProductDetailContent
      slug={slug}
      contentByLanguage={storePageContent}
      storeBasePath="/food-and-beverage/store"
      initialProduct={initialProduct}
      liveProducts={liveProducts}
    />
  );
}
