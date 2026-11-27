import type { StoreProduct } from "@/components/store/types";

export type OpenCartFetchOptions = {
  category?: string;
  slug?: string;
  lang?: "it" | "en";
  revalidate?: number;
};

type OpenCartApiResponse = {
  success: boolean;
  category?: string;
  count?: number;
  products?: (StoreProduct & { inStock?: boolean; quantity?: number })[];
  error?: string;
};

const OPENCART_API_URL =
  process.env.OPENCART_API_URL || "https://shop.twolionsinternational.com";
const OPENCART_API_SECRET =
  process.env.OPENCART_API_SECRET || "TwoLions_LiveSecret_2026_KeySecure";

function normalizeProductDisplayName(name: string, slug: string): string {
  const n = name.toLowerCase();
  const s = slug.toLowerCase();
  if (n.includes("weisse") || n.includes("wheat") || s.includes("weisse"))
    return "Two Lions Beer - WEISSE";
  if (n.includes("lager") || n.includes("lagher") || s.includes("lager"))
    return "Two Lions Beer - LAGER CHIARA";
  if (n.includes("ipa") || n.includes("pale ale") || s.includes("lpa"))
    return "Two Lions Beer - IPA";
  if (n.includes("blanche") || n.includes("white") || s.includes("blanche"))
    return "Two Lions Beer - BLANCHE";
  if (n.includes("femme") || s.includes("femme"))
    return "Cagliari pour femme - ROSSO";
  if (n.includes("homme") || s.includes("homme"))
    return "Cagliari pour homme - BLU";
  if (n.includes("unisex") || s.includes("unisex"))
    return "Cagliari unisex - ROSSOBLU";
  if (n.includes("two lions") || s.includes("two-lions"))
    return "Two Lions - FOR MAN";
  return name;
}

function buildFetchCacheInit(
  revalidate: number,
  tags: string[]
): Pick<RequestInit, "cache" | "next"> {
  if (revalidate <= 0) {
    return { cache: "no-store" };
  }
  return { next: { revalidate, tags } };
}

function isRealOpenCartImage(url: string): boolean {
  return url.length > 0 && !/no_image|placeholder/i.test(url);
}

function normalizeOpenCartImageUrl(rawUrl: string): string {
  const cleaned = rawUrl.replace(/&amp;/g, "&").trim();
  if (!cleaned) return "";
  try {
    return new URL(cleaned, OPENCART_API_URL).toString();
  } catch {
    return cleaned;
  }
}

async function fetchLiveOpenCartProductImage(
  productId: string,
  languageParam: string,
  revalidateTag: string,
  revalidate: number
): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const url = `${OPENCART_API_URL}/index.php?route=product/product&product_id=${productId}&language=${languageParam}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "text/html" },
      ...buildFetchCacheInit(revalidate, [revalidateTag]),
    });
    clearTimeout(timeout);
    if (!res.ok) return null;

    const html = await res.text();
    const popupBlock = html.match(
      /<div class="image[^"]*">([\s\S]*?)<\/div>/i
    )?.[1];
    if (!popupBlock) return null;

    const hrefMatch = popupBlock.match(/<a [^>]*href="([^"]+)"/i);
    const imgMatch = popupBlock.match(/<img [^>]*src="([^"]+)"/i);
    const candidate = hrefMatch?.[1] || imgMatch?.[1] || "";
    const normalized = normalizeOpenCartImageUrl(candidate);
    return isRealOpenCartImage(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

function parseOpenCartPrice(raw: string): { price: string; amountCents: number } {
  const numeric = raw.replace(/[^0-9.,]/g, "").replace(",", ".");
  const value = Number.parseFloat(numeric);
  if (!Number.isFinite(value) || value <= 0) {
    return { price: "00,00€", amountCents: 0 };
  }
  const amountCents = Math.round(value * 100);
  const price = `${value.toFixed(2).replace(".", ",")}€`;
  return { price, amountCents };
}

function sortPerfumes(products: StoreProduct[]): StoreProduct[] {
  const getOrder = (item: StoreProduct) => {
    const n = item.name.toLowerCase();
    const s = item.slug.toLowerCase();
    if (n.includes("femme") || s.includes("femme")) return 1;
    if (n.includes("homme") || s.includes("homme")) return 2;
    if (n.includes("unisex") || s.includes("unisex")) return 3;
    if (n.includes("two lions") || s.includes("two-lions") || n.includes("man"))
      return 4;
    return 99;
  };
  return [...products].sort((a, b) => getOrder(a) - getOrder(b));
}

function sortBeers(products: StoreProduct[]): StoreProduct[] {
  const getOrder = (item: StoreProduct) => {
    const n = item.name.toLowerCase();
    const s = item.slug.toLowerCase();
    if (n.includes("weisse") || n.includes("wheat") || s.includes("weisse"))
      return 1;
    if (n.includes("lager") || n.includes("lagher") || s.includes("lager"))
      return 2;
    if (n.includes("ipa") || n.includes("pale ale") || s.includes("lpa"))
      return 3;
    if (n.includes("blanche") || s.includes("white") || s.includes("blanche"))
      return 4;
    return 99;
  };
  return [...products].sort((a, b) => getOrder(a) - getOrder(b));
}

async function fetchLiveOpenCartStoreParfums(
  lang: "it" | "en" = "it",
  revalidate = 60
): Promise<StoreProduct[]> {
  const languageParam = lang === "en" ? "en-gb" : "it-it";
  const urls = [
    `${OPENCART_API_URL}/index.php?route=product/category&path=60&language=${languageParam}`,
    `${OPENCART_API_URL}/index.php?route=product/search&search=LIONS&language=${languageParam}`,
  ];

  const seen = new Set<string>();
  const parsedProducts: StoreProduct[] = [];

  for (const url of urls) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "text/html" },
        ...buildFetchCacheInit(revalidate, ["opencart-parfum"]),
      });
      clearTimeout(timeout);

      if (!res.ok) continue;
      const html = await res.text();
      const regex =
        /<div class="product-thumb">([\s\S]*?)<\/form>\s*<\/div>\s*<\/div>/g;
      let match;

      while ((match = regex.exec(html)) !== null) {
        const chunk = match[1];
        const idMatch = chunk.match(/product_id=(\d+)/);
        const nameMatch = chunk.match(/<h4><a [^>]*>([^<]+)<\/a><\/h4>/);
        const imgMatch = chunk.match(/<img [^>]*src="([^"]+)"/);
        const descMatch = chunk.match(/<p>([\s\S]*?)<\/p>/);
        const priceMatch = chunk.match(/class="price-new">([^<]+)<\/span>/);

        if (!idMatch || !nameMatch) continue;
        const ocId = idMatch[1];
        if (seen.has(ocId)) continue;
        seen.add(ocId);

        const rawName = nameMatch[1].trim();
        const nLower = rawName.toLowerCase();
        // Escludi le birre trovate via search=LIONS dalla lista profumi
        if (
          nLower.includes("beer") ||
          nLower.includes("birra") ||
          nLower.includes("weisse") ||
          nLower.includes("lager") ||
          nLower.includes("lagher") ||
          nLower.includes("blanche")
        ) {
          continue;
        }

        const rawDesc = descMatch
          ? descMatch[1].replace(/<[^>]+>/g, " ").trim()
          : "";
        const { price, amountCents } = parseOpenCartPrice(
          priceMatch ? priceMatch[1].trim() : "00,00€"
        );

        let slug = "parfum-product";
        let imageSrc = imgMatch ? imgMatch[1] : "";
        let baseId = `PF-${ocId}`;
        let displayName = rawName;

        if (nLower.includes("femme")) {
          slug = "cagliari-pour-femme-rosso";
          baseId = "PF-CAG-FEMME";
          displayName = "Cagliari pour femme - ROSSO";
          imageSrc = "/Parfum_Bottles/Cagliari_pourFemme.jpeg";
        } else if (nLower.includes("homme")) {
          slug = "cagliari-pour-homme-blu";
          baseId = "PF-CAG-HOMME";
          displayName = "Cagliari pour homme - BLU";
          imageSrc = "/Parfum_Bottles/Cagliari_pourHomme.jpeg";
        } else if (nLower.includes("unisex")) {
          slug = "cagliari-unisex-rossoblu";
          baseId = "PF-CAG-UNISEX";
          displayName = "Cagliari unisex - ROSSOBLU";
          imageSrc = "/Parfum_Bottles/Cagliari_unisex.jpeg";
        } else if (nLower.includes("two lions") || nLower.includes("man")) {
          slug = "two-lions-for-man";
          baseId = "PF-TL-MAN";
          displayName = "Two Lions - FOR MAN";
          imageSrc = "/Parfum_Bottles/TwoLions_forMan.jpg";
        }

        parsedProducts.push({
          id: baseId,
          slug,
          category: "Parfum",
          name: displayName,
          amountCents,
          price,
          isDiscounted: false,
          shortDescription:
            rawDesc.slice(0, 160) + (rawDesc.length > 160 ? "..." : ""),
          fullDescription: [rawDesc],
          imageSrc,
          imageAlt: displayName,
          formats: [
            {
              id: `${baseId}-50ML`,
              slug: `${slug}-50ml`,
              label: "50 ml",
              price: "00,00€",
              amountCents: 0,
              isDiscounted: false,
              inStock: true,
              quantity: 50,
            },
            {
              id: `${baseId}-10ML`,
              slug: `${slug}-10ml`,
              label: "10 ml",
              price: "00,00€",
              amountCents: 0,
              isDiscounted: false,
              inStock: true,
              quantity: 50,
            },
          ],
          inStock: true,
          quantity: 100,
        });
      }
    } catch {
      // Ignora errori di rete temporanei
    }
  }

  return sortPerfumes(parsedProducts);
}

async function fetchLiveOpenCartStoreBeers(
  lang: "it" | "en" = "it",
  revalidate = 60
): Promise<StoreProduct[]> {
  const languageParam = lang === "en" ? "en-gb" : "it-it";
  const urls = [
    `${OPENCART_API_URL}/index.php?route=product/category&path=59_62&language=${languageParam}`,
    `${OPENCART_API_URL}/index.php?route=product/category&path=59&language=${languageParam}`,
    `${OPENCART_API_URL}/index.php?route=product/search&search=WEISSE&language=${languageParam}`,
  ];

  const seen = new Set<string>();
  const parsedProducts: Array<{ ocId: string; product: StoreProduct }> = [];
  const categoryLabel = lang === "it" ? "Birra" : "Beer";

  for (const url of urls) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "text/html" },
        ...buildFetchCacheInit(revalidate, ["opencart-food-and-beverage"]),
      });
      clearTimeout(timeout);

      if (!res.ok) continue;
      const html = await res.text();
      const regex =
        /<div class="product-thumb">([\s\S]*?)<\/form>\s*<\/div>\s*<\/div>/g;
      let match;

      while ((match = regex.exec(html)) !== null) {
        const chunk = match[1];
        const idMatch = chunk.match(/product_id=(\d+)/);
        const nameMatch = chunk.match(/<h4><a [^>]*>([^<]+)<\/a><\/h4>/);
        const imgMatch = chunk.match(/<img [^>]*src="([^"]+)"/);
        const descMatch = chunk.match(/<p>([\s\S]*?)<\/p>/);
        const priceMatch = chunk.match(/class="price-new">([^<]+)<\/span>/);

        if (!idMatch || !nameMatch) continue;
        const ocId = idMatch[1];
        if (seen.has(ocId)) continue;
        seen.add(ocId);

        const rawName = nameMatch[1].trim();
        const nLower = rawName.toLowerCase();
        const rawDesc = descMatch
          ? descMatch[1].replace(/<[^>]+>/g, " ").trim()
          : "";
        const { price, amountCents } = parseOpenCartPrice(
          priceMatch ? priceMatch[1].trim() : "00,00€"
        );

        let slug = `food-product-${ocId}`;
        let baseId = `FB-${ocId}`;
        let displayName = rawName;
        if (nLower.includes("weisse") || nLower.includes("wheat")) {
          slug = "twolions-birra-weisse";
          baseId = "FB-BEER-WEISSE";
          displayName = "Two Lions Beer - WEISSE";
        } else if (nLower.includes("lager") || nLower.includes("lagher")) {
          slug = "twolions-birra-lager";
          baseId = "FB-BEER-LAGER";
          displayName = "Two Lions Beer - LAGER CHIARA";
        } else if (nLower.includes("ipa") || nLower.includes("pale ale")) {
          slug = "twolions-birra-lpa";
          baseId = "FB-BEER-IPA";
          displayName = "Two Lions Beer - IPA";
        } else if (nLower.includes("blanche") || nLower.includes("white")) {
          slug = "twolions-birra-blanche";
          baseId = "FB-BEER-BLANCHE";
          displayName = "Two Lions Beer - BLANCHE";
        }

        const rawImg = normalizeOpenCartImageUrl(imgMatch ? imgMatch[1] : "");
        const imageSrc = isRealOpenCartImage(rawImg)
          ? rawImg
          : "/Food&Beverage/birra_sfondo_mare.png";

        parsedProducts.push({
          ocId,
          product: {
            id: baseId,
            slug,
            category: categoryLabel,
            name: displayName,
            amountCents,
            price,
            isDiscounted: false,
            shortDescription:
              rawDesc.slice(0, 160) + (rawDesc.length > 160 ? "..." : ""),
            fullDescription: [rawDesc],
            imageSrc,
            imageAlt: displayName,
            formats: [
              {
                id: `${baseId}-33CL`,
                slug: `${slug}-33cl`,
                label: "33 cl",
                price,
                amountCents,
                isDiscounted: false,
                inStock: amountCents > 0,
                quantity: 50,
              },
              {
                id: `${baseId}-50CL`,
                slug: `${slug}-50cl`,
                label: "50 cl",
                price,
                amountCents,
                isDiscounted: false,
                inStock: amountCents > 0,
                quantity: 50,
              },
            ],
            inStock: amountCents > 0,
            quantity: 100,
          },
        });
      }
    } catch {
      // Ignora errori di rete temporanei
    }
  }

  const enrichedProducts = await Promise.all(
    parsedProducts.map(async ({ ocId, product }) => {
      const highResImage = await fetchLiveOpenCartProductImage(
        ocId,
        languageParam,
        "opencart-food-and-beverage",
        revalidate
      );
      if (!highResImage) return product;
      return {
        ...product,
        imageSrc: highResImage,
      };
    })
  );

  return sortBeers(enrichedProducts);
}

/**
 * Recupera i prodotti direttamente dall'installazione OpenCart.
 * In caso di errore o server non raggiungibile, restituisce null per permettere
 * al chiamante di effettuare il fallback sui dati statici locali senza crashare.
 */
export async function getOpenCartProducts(
  options: OpenCartFetchOptions = {}
): Promise<StoreProduct[] | null> {
  const {
    category,
    slug,
    lang = "it",
    revalidate = process.env.NODE_ENV === "development" ? 0 : 60,
  } = options;

  const endpoints = [
    "/index.php?route=extension/twolions/products",
    "/api_products.php",
  ];

  for (const endpoint of endpoints) {
    const url = new URL(endpoint, OPENCART_API_URL);
    if (category) url.searchParams.set("category", category);
    if (slug) url.searchParams.set("slug", slug);
    if (lang) url.searchParams.set("lang", lang);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(url.toString(), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${OPENCART_API_SECRET}`,
          Accept: "application/json",
        },
        ...buildFetchCacheInit(revalidate, [
          "opencart-products",
          ...(category ? [`opencart-${category}`] : []),
        ]),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (res.ok) {
        const data = (await res.json()) as OpenCartApiResponse;
        if (
          data.success &&
          Array.isArray(data.products) &&
          data.products.length > 0
        ) {
          let mapped: StoreProduct[] = data.products.map((p) => {
            const displayName = normalizeProductDisplayName(p.name, p.slug);
            return {
              id: p.id,
              slug: p.slug,
              category: p.category,
              name: displayName,
              amountCents: p.amountCents,
              price: p.price,
              isDiscounted: Boolean(p.isDiscounted),
              shortDescription: p.shortDescription,
              fullDescription: Array.isArray(p.fullDescription)
                ? p.fullDescription
                : [p.shortDescription],
              imageSrc: p.imageSrc,
              imageAlt: displayName,
              formats: p.formats,
              inStock:
                typeof p.inStock === "boolean"
                  ? p.inStock
                  : p.quantity
                    ? p.quantity > 0
                    : true,
              quantity: typeof p.quantity === "number" ? p.quantity : 0,
            };
          });

          if (!category || category.toLowerCase() === "parfum") {
            mapped = sortPerfumes(mapped);
          } else if (category.toLowerCase() === "food-and-beverage") {
            mapped = sortBeers(mapped);
          }

          if (slug) {
            mapped = mapped.filter(
              (p) =>
                p.slug === slug || p.formats?.some((f) => f.slug === slug)
            );
          }
          return mapped;
        }
      }
    } catch {
      // Prova endpoint successivo
    }
  }

  const normalizedCategory = category?.toLowerCase();
  const normalizedSlug = slug?.toLowerCase() || "";

  // Fallback per Food & Beverage (Birre) dalla vetrina pubblica live di OpenCart
  if (
    normalizedCategory === "food-and-beverage" ||
    (!normalizedCategory &&
      (normalizedSlug.includes("birra") || normalizedSlug.includes("beer")))
  ) {
    try {
      const liveBeers = await fetchLiveOpenCartStoreBeers(lang, revalidate);
      if (liveBeers && liveBeers.length > 0) {
        if (slug) {
          const matchSlug =
            normalizedSlug === "twolions-birra-ipa"
              ? "twolions-birra-lpa"
              : normalizedSlug;
          const filtered = liveBeers.filter(
            (p) =>
              p.slug.toLowerCase() === matchSlug ||
              p.formats?.some((f) => f.slug.toLowerCase() === matchSlug)
          );
          return filtered.length > 0 ? filtered : null;
        }
        return liveBeers;
      }
    } catch {
      // Fallback su null per consentire il fallback statico locale
    }
  }

  // Fallback per categoria "parfum": estrae in tempo reale dalla vetrina pubblica live di OpenCart
  if (!normalizedCategory || normalizedCategory === "parfum") {
    try {
      const liveParfums = await fetchLiveOpenCartStoreParfums(lang, revalidate);
      if (liveParfums && liveParfums.length > 0) {
        if (slug) {
          const filtered = liveParfums.filter(
            (p) => p.slug === slug || p.formats?.some((f) => f.slug === slug)
          );
          return filtered.length > 0 ? filtered : null;
        }
        return liveParfums;
      }
    } catch {
      // Fallback su null per consentire il fallback statico locale
    }
  }

  return null;
}

/**
 * Cerca un singolo prodotto su OpenCart in base allo slug.
 */
export async function getOpenCartProductBySlug(
  slug: string,
  lang: "it" | "en" = "it"
): Promise<StoreProduct | null> {
  const s = slug.toLowerCase();
  const inferredCategory =
    s.includes("birra") || s.includes("beer") ? "food-and-beverage" : "parfum";
  const products = await getOpenCartProducts({
    category: inferredCategory,
    slug,
    lang,
  });
  if (products && products.length > 0) {
    return products[0];
  }
  return null;
}

/**
 * Recupera tutte le categorie sincronizzate con OpenCart (Food & Beverage + Parfum).
 */
export async function getAllLiveOpenCartProducts(
  lang: "it" | "en" = "it",
  revalidate?: number
): Promise<StoreProduct[] | null> {
  const [beers, parfums] = await Promise.all([
    getOpenCartProducts({ category: "food-and-beverage", lang, revalidate }),
    getOpenCartProducts({ category: "parfum", lang, revalidate }),
  ]);
  const combined = [...(beers ?? []), ...(parfums ?? [])];
  return combined.length > 0 ? combined : null;
}
