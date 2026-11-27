import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { StoreProduct } from "@/components/store/types";
import { getOpenCartProductBySlug, getOpenCartProducts } from "@/lib/opencart";
import ProductDetailContent from "./ProductDetailContent";
import { getStoreProduct, storePageContent } from "../storeContent";

function findLiveProductBySlug(
  liveProducts: StoreProduct[] | null,
  slug: string
): StoreProduct | null {
  if (!liveProducts || liveProducts.length === 0) return null;
  const normalizedSlug = slug.toLowerCase();
  const matchSlug =
    normalizedSlug === "twolions-birra-ipa"
      ? "twolions-birra-lpa"
      : normalizedSlug;
  return (
    liveProducts.find(
      (p) =>
        p.slug.toLowerCase() === matchSlug ||
        p.formats?.some((f) => f.slug.toLowerCase() === matchSlug)
    ) ?? null
  );
}

type ProductPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateStaticParams() {
  const live = await getOpenCartProducts({ category: "food-and-beverage" });
  const staticSlugs = storePageContent.it.products.flatMap((product) => [
    { slug: product.slug },
    ...(product.formats?.map((f) => ({ slug: f.slug })) ?? []),
  ]);

  if (live && live.length > 0) {
    const hasIpa = live.some((p) => p.slug === "twolions-birra-lpa");
    const liveSlugs = live.flatMap((p) => [
      { slug: p.slug },
      ...(p.formats?.map((f) => ({ slug: f.slug })) ?? []),
      ...(hasIpa && p.slug === "twolions-birra-lpa"
        ? [
            { slug: "twolions-birra-ipa" },
            { slug: "twolions-birra-ipa-33cl" },
            { slug: "twolions-birra-ipa-50cl" },
          ]
        : []),
    ]);
    const allSlugs = Array.from(
      new Set([...staticSlugs.map((s) => s.slug), ...liveSlugs.map((s) => s.slug)])
    );
    return allSlugs.map((slug) => ({ slug }));
  }

  return staticSlugs;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const liveProduct = await getOpenCartProductBySlug(slug, "it");
  const product = liveProduct || getStoreProduct("it", slug);

  if (!product) {
    return {
      title: "Prodotto | Two Lions",
    };
  }

  return {
    title: `${product.name} | Two Lions`,
    description: product.shortDescription,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const liveProducts = await getOpenCartProducts({
    category: "food-and-beverage",
  });
  const liveProduct =
    findLiveProductBySlug(liveProducts, slug) ||
    (await getOpenCartProductBySlug(slug, "it"));
  const product = liveProduct || getStoreProduct("it", slug);

  if (!product) {
    notFound();
  }

  return (
    <ProductDetailContent
      slug={slug}
      initialProduct={product}
      liveProducts={liveProducts}
    />
  );
}
