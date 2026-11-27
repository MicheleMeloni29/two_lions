import { NextResponse } from "next/server";
import { getAllLiveOpenCartProducts, getOpenCartProducts } from "@/lib/opencart";

type OpenCartProductsRequestBody = {
  category?: string;
  slug?: string;
  lang?: string;
};

export async function POST(request: Request) {
  let body: OpenCartProductsRequestBody = {};
  try {
    body = (await request.json()) as OpenCartProductsRequestBody;
  } catch {
    body = {};
  }

  const category = body.category?.trim() || "";
  const slug = body.slug?.trim() || undefined;
  const lang: "it" | "en" = body.lang === "en" ? "en" : "it";

  try {
    const products =
      !category || category === "all"
        ? await getAllLiveOpenCartProducts(lang, 0)
        : await getOpenCartProducts({
            category,
            slug,
            lang,
            revalidate: 0,
          });

    return NextResponse.json(
      {
        success: true,
        category: category || "all",
        count: products?.length ?? 0,
        products: products ?? [],
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Errore OpenCart live.";
    return NextResponse.json(
      { success: false, error: message, products: [] },
      { status: 502 }
    );
  }
}
