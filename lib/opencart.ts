import type { StoreProduct, StoreProductFormat } from "@/components/store/types";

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

function stripOpenCartImageCachePath(pathname: string): string {
  if (!/\/image\/cache\//i.test(pathname)) {
    return pathname;
  }
  return pathname
    .replace(/\/image\/cache\//i, "/image/")
    .replace(/-\d+x\d+(?=\.[a-z0-9]+$)/i, "");
}

function normalizeOpenCartImageUrl(rawUrl: string): string {
  const cleaned = rawUrl.replace(/&amp;/g, "&").trim();
  if (!cleaned) return "";
  if (/^\/(Food&Beverage|Parfum_Bottles|Breda2026_Merch)\//.test(cleaned)) {
    return cleaned;
  }
  try {
    const resolved = new URL(cleaned, OPENCART_API_URL);
    resolved.pathname = stripOpenCartImageCachePath(resolved.pathname);
    return resolved.toString();
  } catch {
    return stripOpenCartImageCachePath(cleaned);
  }
}

function formatEuroFromCents(amountCents: number): string {
  if (amountCents <= 0) return "00,00€";
  return `${(amountCents / 100).toFixed(2).replace(".", ",")}€`;
}

type ParsedSizeInfo = {
  label: string;
  slugPart: string;
  sizeOrder: number;
};

function detectBeerSizeFromText(text: string): ParsedSizeInfo | null {
  const has33 = /\b33\s*cl\b/i.test(text);
  const has50 = /\b50\s*cl\b/i.test(text);
  if (has33 && has50) {
    return null;
  }
  if (has33) {
    return { label: "33 cl", slugPart: "33cl", sizeOrder: 33 };
  }
  if (has50) {
    return { label: "50 cl", slugPart: "50cl", sizeOrder: 50 };
  }
  const genericMatch = text.match(/\b(\d+(?:[.,]\d+)?)\s*(cl|ml|l)\b/i);
  if (genericMatch) {
    const unit = genericMatch[2].toLowerCase();
    return {
      label: `${genericMatch[1]} ${unit}`,
      slugPart: `${genericMatch[1].replace(",", ".")}${unit}`.toLowerCase(),
      sizeOrder: Number.parseFloat(genericMatch[1].replace(",", ".")),
    };
  }
  return null;
}

function parseOptionLabelParts(
  rawLabel: string,
  forcedSize: ParsedSizeInfo | null
): {
  label: string;
  slugPart: string;
  sizeLabel?: string;
  packLabel?: string;
  sortOrder: number;
} {
  const cleaned = rawLabel.replace(/\s+/g, " ").trim();
  const detectedSize = detectBeerSizeFromText(cleaned);
  const sizeInfo = detectedSize ?? forcedSize;

  let remainder = cleaned;
  if (detectedSize) {
    remainder = cleaned
      .replace(/\b\d+(?:[.,]\d+)?\s*(?:cl|ml|l)\b/i, "")
      .replace(/^[\s\-–·|/()]+|[\s\-–·|/()]+$/g, "")
      .trim();
  }

  const sizeOrder = sizeInfo?.sizeOrder ?? 999;
  const packMatch = remainder.match(/(\d+)/);
  const packOrder = packMatch ? Number.parseInt(packMatch[1], 10) : 1;
  const sortOrder = sizeOrder * 1000 + packOrder;

  if (remainder.length > 0 && sizeInfo) {
    const packSlug = remainder.replace(/[^A-Za-z0-9]+/g, "").toLowerCase();
    return {
      label: `${sizeInfo.label} · ${remainder}`,
      slugPart: `${sizeInfo.slugPart}-${packSlug}`,
      sizeLabel: sizeInfo.label,
      packLabel: remainder,
      sortOrder,
    };
  }

  if (sizeInfo) {
    return {
      label: sizeInfo.label,
      slugPart: sizeInfo.slugPart,
      sizeLabel: sizeInfo.label,
      sortOrder,
    };
  }

  const slugPart = cleaned.replace(/[^A-Za-z0-9]+/g, "").toLowerCase();
  return {
    label: cleaned,
    slugPart,
    packLabel: remainder || cleaned,
    sortOrder,
  };
}

function parseOpenCartProductCode(html: string): string | undefined {
  const codeMatch = html.match(
    /<li>\s*(?:Product\s*Code|Codice\s*Prodotto|Modello|Model)\s*:([^<]+)<\/li>/i
  );
  if (!codeMatch) return undefined;
  const code = codeMatch[1].replace(/\s+/g, " ").trim();
  return code || undefined;
}

function parseOpenCartProductEan(html: string): string | undefined {
  const eanMatch = html.match(
    /<li>\s*(?:EAN(?:-?13)?|Codice\s*EAN)\s*:([^<]+)<\/li>/i
  );
  if (!eanMatch) return undefined;
  const ean = eanMatch[1].replace(/\s+/g, " ").trim();
  return ean || undefined;
}

function parseOpenCartAvailability(html: string): boolean {
  const availMatch = html.match(
    /<li>\s*(?:Availability|Disponibilit(?:à|&agrave;|a))\s*:([^<]+)<\/li>/i
  );
  if (!availMatch) return false;
  const text = availMatch[1].replace(/\s+/g, " ").trim();
  if (!text) return false;
  if (
    /out\s*of\s*stock|esaurit|non\s*disponibil|pre-?order|2-3\s*days|unavailable/i.test(
      text
    )
  ) {
    return false;
  }
  if (/in\s*stock|disponibil/i.test(text)) {
    return true;
  }
  if (/^\d+$/.test(text)) {
    return Number.parseInt(text, 10) > 0;
  }
  return false;
}

function parseOpenCartProductOptions(
  html: string,
  baseId: string,
  baseSlug: string,
  baseAmountCents: number,
  productInStock: boolean,
  forcedSize: ParsedSizeInfo | null,
  productCode?: string,
  productEan?: string
): StoreProductFormat[] {
  const formBlock = html.match(/<form id="form-product">([\s\S]*?)<\/form>/i)?.[1];
  if (!formBlock) return [];

  const labelRegex =
    /<label [^>]*for="input-option-value-\d+"[^>]*>([\s\S]*?)<\/label>/gi;
  const parsed: Array<StoreProductFormat & { _order: number }> = [];
  let match;

  while ((match = labelRegex.exec(formBlock)) !== null) {
    const text = match[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (!text) continue;

    const optionMatch = text.match(
      /^(.+?)\s*\(\s*([+-])\s*[^0-9.,]*([0-9]+(?:[.,][0-9]+)?)\s*[^)]*\)\s*$/
    );

    const rawLabel = optionMatch ? optionMatch[1].trim() : text;
    const parts = parseOptionLabelParts(rawLabel, forcedSize);
    if (!parts.slugPart) continue;

    let finalCents = baseAmountCents;
    if (optionMatch) {
      const sign = optionMatch[2];
      const deltaValue = Number.parseFloat(optionMatch[3].replace(",", "."));
      if (Number.isFinite(deltaValue)) {
        const deltaCents = Math.round(deltaValue * 100);
        finalCents =
          sign === "-"
            ? Math.max(0, baseAmountCents - deltaCents)
            : baseAmountCents + deltaCents;
      }
    }

    const isFormatInStock = productInStock && finalCents > 0;
    const formatIdPrefix = productCode || baseId;
    const suffix = parts.slugPart.toUpperCase();
    const formatId = formatIdPrefix.toUpperCase().endsWith(`-${suffix}`)
      ? formatIdPrefix
      : `${formatIdPrefix}-${suffix}`;
    parsed.push({
      id: formatId,
      slug: `${baseSlug}-${parts.slugPart}`,
      label: parts.label,
      price: formatEuroFromCents(finalCents),
      amountCents: finalCents,
      ...(productCode ? { code: productCode } : {}),
      ...(productEan ? { ean: productEan } : {}),
      ...(parts.sizeLabel ? { sizeLabel: parts.sizeLabel } : {}),
      ...(parts.packLabel ? { packLabel: parts.packLabel } : {}),
      isDiscounted: false,
      inStock: isFormatInStock,
      quantity: isFormatInStock ? 50 : 0,
      _order: parts.sortOrder,
    });
  }

  parsed.sort((a, b) => a._order - b._order);
  return parsed.map((item) => ({
    id: item.id,
    slug: item.slug,
    label: item.label,
    price: item.price,
    amountCents: item.amountCents,
    ...(item.imageSrc ? { imageSrc: item.imageSrc } : {}),
    ...(item.code ? { code: item.code } : {}),
    ...(item.ean ? { ean: item.ean } : {}),
    ...(item.sizeLabel ? { sizeLabel: item.sizeLabel } : {}),
    ...(item.packLabel ? { packLabel: item.packLabel } : {}),
    isDiscounted: item.isDiscounted,
    inStock: item.inStock,
    quantity: item.quantity,
  }));
}

async function fetchLiveOpenCartProductDetails(
  productId: string,
  languageParam: string,
  revalidateTag: string,
  revalidate: number,
  baseId: string,
  baseSlug: string,
  baseAmountCents: number,
  forcedSize: ParsedSizeInfo | null = null
): Promise<{
  imageSrc: string | null;
  formats: StoreProductFormat[];
  inStock: boolean;
  productCode?: string;
  productEan?: string;
}> {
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
    if (!res.ok) return { imageSrc: null, formats: [], inStock: false };

    const html = await res.text();
    const inStock = parseOpenCartAvailability(html);
    const productCode = parseOpenCartProductCode(html);
    const productEan = parseOpenCartProductEan(html);
    let imageSrc: string | null = null;
    const popupBlock = html.match(
      /<div class="image[^"]*">([\s\S]*?)<\/div>/i
    )?.[1];
    if (popupBlock) {
      const hrefMatch = popupBlock.match(/<a [^>]*href="([^"]+)"/i);
      const imgMatch = popupBlock.match(/<img [^>]*src="([^"]+)"/i);
      const candidate = hrefMatch?.[1] || imgMatch?.[1] || "";
      const normalized = normalizeOpenCartImageUrl(candidate);
      if (isRealOpenCartImage(normalized)) {
        imageSrc = normalized;
      }
    }

    const effectiveSize =
      forcedSize ?? (productCode ? detectBeerSizeFromText(productCode) : null);
    const formats = parseOpenCartProductOptions(
      html,
      baseId,
      baseSlug,
      baseAmountCents,
      inStock,
      effectiveSize,
      productCode,
      productEan
    );

    return { imageSrc, formats, inStock, productCode, productEan };
  } catch {
    return { imageSrc: null, formats: [], inStock: false };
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
    if (n.includes("lager") || n.includes("lagher") || s.includes("lager"))
      return 1;
    if (n.includes("blanche") || n.includes("white") || s.includes("blanche"))
      return 2;
    if (n.includes("weisse") || n.includes("wheat") || s.includes("weisse"))
      return 3;
    if (n.includes("ipa") || n.includes("pale ale") || s.includes("lpa"))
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
  const parsedProducts: Array<{ ocId: string; product: StoreProduct }> = [];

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
        let fallbackImageSrc = "";
        let baseId = `PF-${ocId}`;
        let displayName = rawName;

        if (nLower.includes("femme")) {
          slug = "cagliari-pour-femme-rosso";
          baseId = "PF-CAG-FEMME";
          displayName = "Cagliari pour femme - ROSSO";
          fallbackImageSrc = "/Parfum_Bottles/Cagliari_pourFemme.jpeg";
        } else if (nLower.includes("homme")) {
          slug = "cagliari-pour-homme-blu";
          baseId = "PF-CAG-HOMME";
          displayName = "Cagliari pour homme - BLU";
          fallbackImageSrc = "/Parfum_Bottles/Cagliari_pourHomme.jpeg";
        } else if (nLower.includes("unisex")) {
          slug = "cagliari-unisex-rossoblu";
          baseId = "PF-CAG-UNISEX";
          displayName = "Cagliari unisex - ROSSOBLU";
          fallbackImageSrc = "/Parfum_Bottles/Cagliari_unisex.jpeg";
        } else if (nLower.includes("two lions") || nLower.includes("man")) {
          slug = "two-lions-for-man";
          baseId = "PF-TL-MAN";
          displayName = "Two Lions - FOR MAN";
          fallbackImageSrc = "/Parfum_Bottles/TwoLions_forMan.jpg";
        }

        const rawImg = normalizeOpenCartImageUrl(imgMatch ? imgMatch[1] : "");
        const imageSrc = isRealOpenCartImage(rawImg)
          ? rawImg
          : fallbackImageSrc;

        parsedProducts.push({
          ocId,
          product: {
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
                inStock: false,
                quantity: 0,
              },
              {
                id: `${baseId}-10ML`,
                slug: `${slug}-10ml`,
                label: "10 ml",
                price: "00,00€",
                amountCents: 0,
                isDiscounted: false,
                inStock: false,
                quantity: 0,
              },
            ],
            inStock: false,
            quantity: 0,
          },
        });
      }
    } catch {
      // Ignora errori di rete temporanei
    }
  }

  const enrichedPerfumes = await Promise.all(
    parsedProducts.map(async ({ ocId, product }) => {
      const detail = await fetchLiveOpenCartProductDetails(
        ocId,
        languageParam,
        "opencart-parfum",
        revalidate,
        product.id,
        product.slug,
        product.amountCents
      );
      const resolvedImageSrc = detail.imageSrc || product.imageSrc;
      const nextFormats = product.formats?.map((fmt) => {
        const matchFmt = detail.formats.find(
          (df) =>
            df.label.replace(/\s+/g, "").toLowerCase() ===
            fmt.label.replace(/\s+/g, "").toLowerCase()
        );
        return matchFmt
          ? {
              ...fmt,
              imageSrc: matchFmt.imageSrc || resolvedImageSrc,
              ...(matchFmt.code ? { code: matchFmt.code } : {}),
              ...(matchFmt.ean || detail.productEan
                ? { ean: matchFmt.ean || detail.productEan }
                : {}),
              price: matchFmt.price || fmt.price,
              amountCents: matchFmt.amountCents || fmt.amountCents,
              inStock: detail.inStock && matchFmt.inStock,
              quantity: detail.inStock ? matchFmt.quantity : 0,
            }
          : {
              ...fmt,
              imageSrc: fmt.imageSrc || resolvedImageSrc,
              ...(detail.productCode ? { code: detail.productCode } : {}),
              ...(detail.productEan ? { ean: detail.productEan } : {}),
              inStock: detail.inStock,
              quantity: detail.inStock ? 50 : 0,
            };
      });
      return {
        ...product,
        ...(detail.productCode ? { code: detail.productCode } : {}),
        ...(detail.productEan ? { ean: detail.productEan } : {}),
        imageSrc: resolvedImageSrc,
        formats: nextFormats,
        inStock: detail.inStock,
        quantity: detail.inStock ? 100 : 0,
      };
    })
  );

  return sortPerfumes(enrichedPerfumes);
}

function resolveCanonicalBeerSlug(name: string, slug: string): {
  slug: string;
  baseId: string;
  displayName: string;
} {
  const nLower = name.toLowerCase();
  const sLower = slug.toLowerCase();
  if (nLower.includes("weisse") || nLower.includes("wheat") || sLower.includes("weisse")) {
    return {
      slug: "twolions-birra-weisse",
      baseId: "FB-BEER-WEISSE",
      displayName: "Two Lions Beer - WEISSE",
    };
  }
  if (nLower.includes("lager") || nLower.includes("lagher") || sLower.includes("lager")) {
    return {
      slug: "twolions-birra-lager",
      baseId: "FB-BEER-LAGER",
      displayName: "Two Lions Beer - LAGER CHIARA",
    };
  }
  if (nLower.includes("ipa") || nLower.includes("pale ale") || sLower.includes("lpa")) {
    return {
      slug: "twolions-birra-lpa",
      baseId: "FB-BEER-IPA",
      displayName: "Two Lions Beer - IPA",
    };
  }
  if (nLower.includes("blanche") || nLower.includes("white") || sLower.includes("blanche")) {
    return {
      slug: "twolions-birra-blanche",
      baseId: "FB-BEER-BLANCHE",
      displayName: "Two Lions Beer - BLANCHE",
    };
  }
  return {
    slug: slug.replace(/-(33cl|50cl)$/i, ""),
    baseId: "",
    displayName: normalizeProductDisplayName(name, slug),
  };
}

function groupSplitBeerProducts(products: StoreProduct[]): StoreProduct[] {
  const groupedBySlug = new Map<string, StoreProduct>();

  for (const rawItem of products) {
    const canonical = resolveCanonicalBeerSlug(rawItem.name, rawItem.slug);
    const sizeInfo =
      detectBeerSizeFromText(rawItem.name) ||
      detectBeerSizeFromText(rawItem.slug) ||
      (rawItem.code ? detectBeerSizeFromText(rawItem.code) : null) ||
      detectBeerSizeFromText(rawItem.id);

    const rawFormats: StoreProductFormat[] =
      rawItem.formats && rawItem.formats.length > 0
        ? rawItem.formats
        : sizeInfo
          ? [
              {
                id:
                  rawItem.code ||
                  `${canonical.baseId || rawItem.id}-${sizeInfo.slugPart.toUpperCase()}`,
                slug: `${canonical.slug}-${sizeInfo.slugPart}`,
                label: sizeInfo.label,
                sizeLabel: sizeInfo.label,
                price: rawItem.price,
                amountCents: rawItem.amountCents,
                ...(rawItem.code ? { code: rawItem.code } : {}),
                ...(rawItem.ean ? { ean: rawItem.ean } : {}),
                isDiscounted: Boolean(rawItem.isDiscounted),
                inStock: rawItem.inStock !== false && rawItem.amountCents > 0,
                quantity: rawItem.quantity ?? 0,
              },
            ]
          : [];
    const itemFormats = rawFormats.map((f) => ({
      ...f,
      imageSrc: f.imageSrc || rawItem.imageSrc,
      ...(!f.ean && rawItem.ean ? { ean: rawItem.ean } : {}),
    }));

    const existing = groupedBySlug.get(canonical.slug);
    if (!existing) {
      groupedBySlug.set(canonical.slug, {
        ...rawItem,
        id: canonical.baseId || rawItem.id,
        slug: canonical.slug,
        name: canonical.displayName,
        imageAlt: canonical.displayName,
        formats: itemFormats.length > 0 ? [...itemFormats] : undefined,
      });
      continue;
    }

    const mergedFormats = [...(existing.formats ?? [])];
    for (const fmt of itemFormats) {
      const idx = mergedFormats.findIndex((f) => f.slug === fmt.slug);
      if (idx === -1) {
        mergedFormats.push(fmt);
      } else if (fmt.amountCents > 0 || fmt.inStock) {
        mergedFormats[idx] = fmt;
      }
    }

    mergedFormats.sort((a, b) => {
      const sa =
        detectBeerSizeFromText(a.sizeLabel || a.label)?.sizeOrder ?? 999;
      const sb =
        detectBeerSizeFromText(b.sizeLabel || b.label)?.sizeOrder ?? 999;
      if (sa !== sb) return sa - sb;
      const pa = Number.parseInt(
        (a.packLabel || "").match(/\d+/)?.[0] || "1",
        10
      );
      const pb = Number.parseInt(
        (b.packLabel || "").match(/\d+/)?.[0] || "1",
        10
      );
      return pa - pb;
    });

    const isPlaceholderImg = (src: string) =>
      !src || src.includes("birra_sfondo_mare.png");
    const nextImageSrc = !isPlaceholderImg(existing.imageSrc)
      ? existing.imageSrc
      : rawItem.imageSrc;
    const anyInStock = mergedFormats.some(
      (f) => f.inStock !== false && f.amountCents > 0
    );

    groupedBySlug.set(canonical.slug, {
      ...existing,
      amountCents: mergedFormats.length > 1 ? 0 : existing.amountCents,
      price: mergedFormats.length > 1 ? "00,00€" : existing.price,
      imageSrc: nextImageSrc,
      formats: mergedFormats,
      inStock: anyInStock,
      quantity: anyInStock ? 100 : 0,
    });
  }

  return sortBeers(Array.from(groupedBySlug.values()));
}

async function fetchLiveOpenCartStoreBeers(
  lang: "it" | "en" = "it",
  revalidate = 60
): Promise<StoreProduct[]> {
  const languageParam = lang === "en" ? "en-gb" : "it-it";
  const urls = [
    `${OPENCART_API_URL}/index.php?route=product/category&path=59_62&language=${languageParam}&limit=100`,
    `${OPENCART_API_URL}/index.php?route=product/category&path=59&language=${languageParam}&limit=100`,
    `${OPENCART_API_URL}/index.php?route=product/search&search=WEISSE&language=${languageParam}&limit=100`,
    `${OPENCART_API_URL}/index.php?route=product/search&search=BEER&language=${languageParam}&limit=100`,
  ];

  const seen = new Set<string>();
  const parsedProducts: Array<{
    ocId: string;
    forcedSize: ParsedSizeInfo | null;
    product: StoreProduct;
  }> = [];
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

        const forcedSize = detectBeerSizeFromText(rawName);
        parsedProducts.push({
          ocId,
          forcedSize,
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
                inStock: false,
                quantity: 0,
              },
              {
                id: `${baseId}-50CL`,
                slug: `${slug}-50cl`,
                label: "50 cl",
                price,
                amountCents,
                isDiscounted: false,
                inStock: false,
                quantity: 0,
              },
            ],
            inStock: false,
            quantity: 0,
          },
        });
      }
    } catch {
      // Ignora errori di rete temporanei
    }
  }

  const enrichedProducts = await Promise.all(
    parsedProducts.map(async ({ ocId, forcedSize, product }) => {
      const detail = await fetchLiveOpenCartProductDetails(
        ocId,
        languageParam,
        "opencart-food-and-beverage",
        revalidate,
        product.id,
        product.slug,
        product.amountCents,
        forcedSize
      );
      const effectiveSize =
        forcedSize ??
        (detail.productCode
          ? detectBeerSizeFromText(detail.productCode)
          : null);

      let nextFormats: StoreProductFormat[];
      if (detail.formats.length > 0) {
        nextFormats = detail.formats;
      } else if (effectiveSize) {
        const formatInStock = detail.inStock && product.amountCents > 0;
        nextFormats = [
          {
            id:
              detail.productCode ||
              `${product.id}-${effectiveSize.slugPart.toUpperCase()}`,
            slug: `${product.slug}-${effectiveSize.slugPart}`,
            label: effectiveSize.label,
            sizeLabel: effectiveSize.label,
            price: product.price,
            amountCents: product.amountCents,
            ...(detail.productCode ? { code: detail.productCode } : {}),
            ...(detail.productEan ? { ean: detail.productEan } : {}),
            isDiscounted: false,
            inStock: formatInStock,
            quantity: formatInStock ? 50 : 0,
          },
        ];
      } else {
        nextFormats =
          product.formats?.map((f) => ({
            ...f,
            ...(detail.productCode ? { code: detail.productCode } : {}),
            ...(detail.productEan ? { ean: detail.productEan } : {}),
            inStock: detail.inStock && f.amountCents > 0,
            quantity: detail.inStock && f.amountCents > 0 ? 50 : 0,
          })) ?? [];
      }

      const resolvedImageSrc = detail.imageSrc || product.imageSrc;
      const formatsWithImage = nextFormats.map((f) => ({
        ...f,
        imageSrc: f.imageSrc || resolvedImageSrc,
        ...(!f.ean && detail.productEan ? { ean: detail.productEan } : {}),
      }));
      const hasFormatInStock = formatsWithImage.some(
        (f) => f.inStock && f.amountCents > 0
      );
      const productInStock =
        detail.inStock && (hasFormatInStock || product.amountCents > 0);

      return {
        ...product,
        ...(detail.productCode ? { code: detail.productCode } : {}),
        ...(detail.productEan ? { ean: detail.productEan } : {}),
        imageSrc: resolvedImageSrc,
        formats: formatsWithImage,
        inStock: productInStock,
        quantity: productInStock ? 100 : 0,
      };
    })
  );

  // Raggruppa eventuali prodotti distinti per formato (es. "... 33cl" e "... 50cl") sotto un'unica birra
  return groupSplitBeerProducts(enrichedProducts);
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
            const normalizedImageSrc = normalizeOpenCartImageUrl(p.imageSrc || "");
            const productEan = p.ean?.trim() || undefined;
            const productCode = p.code?.trim() || undefined;
            const normalizedFormats = p.formats?.map((f) => {
              const formatEan = f.ean?.trim() || productEan;
              const formatCode = f.code?.trim() || productCode;
              return {
                ...f,
                ...(formatCode ? { code: formatCode } : {}),
                ...(formatEan ? { ean: formatEan } : {}),
                ...(f.imageSrc
                  ? { imageSrc: normalizeOpenCartImageUrl(f.imageSrc) }
                  : {}),
              };
            });
            return {
              id: p.id,
              slug: p.slug,
              category: p.category,
              name: displayName,
              amountCents: p.amountCents,
              price: p.price,
              ...(productCode ? { code: productCode } : {}),
              ...(productEan ? { ean: productEan } : {}),
              isDiscounted: Boolean(p.isDiscounted),
              shortDescription: p.shortDescription,
              fullDescription: Array.isArray(p.fullDescription)
                ? p.fullDescription
                : [p.shortDescription],
              imageSrc: normalizedImageSrc,
              imageAlt: displayName,
              formats: normalizedFormats,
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
            mapped = groupSplitBeerProducts(mapped);
          }

          if (slug) {
            const matchSlug =
              slug.toLowerCase() === "twolions-birra-ipa"
                ? "twolions-birra-lpa"
                : slug.toLowerCase();
            mapped = mapped.filter(
              (p) =>
                p.slug.toLowerCase() === matchSlug ||
                p.formats?.some((f) => f.slug.toLowerCase() === matchSlug)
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
