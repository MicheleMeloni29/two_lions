import type {
  StorePageContent,
  StoreProduct,
  StoreProductFormat,
} from "@/components/store/types";

type BeerCopy = {
  baseId: string;
  baseSlug: string;
  aliases?: string[];
  name: string;
  shortDescription: string;
  fullDescription: string[];
  imageSrc: string;
};

const BEER_PREVIEW_IMAGE = "/Food&Beverage/birra_sfondo_mare.png";

const beerCopy: Record<"it" | "en", BeerCopy[]> = {
  it: [
    {
      baseId: "FB-BEER-LAGER",
      baseSlug: "twolions-birra-lager",
      name: "Two Lions Beer - LAGER CHIARA",
      shortDescription:
        "33CL-50CL – ALC. 4,7% VOL. Freschezza, equilibrio e autenticità. Birra chiara artigianale a bassa fermentazione da malto d'orzo sardo.",
      fullDescription: [
        "33CL-50CL – ALC. 4,7% VOL.",
        "Freschezza, equilibrio e autenticità.",
        "TWO LIONS BEER LAGER CHIARA NASCE DALL'INCONTRO TRA LA TRADIZIONE BIRRARIA E L'AUTENTICITÀ DELLA SARDEGNA. UNA BIRRA ARTIGIANALE DAL CARATTERE FRESCO, ARMONIOSO ED EQUILIBRATO, PENSATA PER ACCOMPAGNARE I MOMENTI DI CONVIVIALITÀ E IL PIACERE DELLO STARE INSIEME.",
        "STILE: LAGER • BIRRA CHIARA A BASSA FERMENTAZIONE.",
        "CARATTERISTICHE: BIRRA BIONDA ARTIGIANALE A BASSA FERMENTAZIONE, CRUDA NON FILTRATA E NON PASTORIZZATA, PRODOTTA CON MATERIE PRIME SELEZIONATE COLTIVATE IN TERRA SARDA.",
        "CONSIGLIO DELLO CHEF: ALTA VERSATILITÀ, È CONSIGLIATA COME APERITIVO E ACCOMPAGNA BENE PIATTI COME LA PIZZA, SALUMI E FORMAGGI SARDI ARTIGIANALI, CROSTONI DI PANE CASERECCIO ACCOMPAGNATI CON CREME DI VERDURE.",
        "TEMPERATURA DI SERVIZIO: 6–7 °C.",
        "BICCHIERE DI SERVIZIO: SERVIRE IN BOCCALE.",
        "IBU (INDICE DI AMARO): 30.",
        "INGREDIENTI: ACQUA PURA DALLE SORGENTI DI S. PIETRO, MALTO D'ORZO SARDO, LUPPOLO, LIEVITO.",
        "ALLERGENI: CONTIENE GLUTINE.",
        "TENERE LA BOTTIGLIA IN POSIZIONE VERTICALE LONTANO DA FONTI LUMINOSE E CONSERVARE IN LUOGO FRESCO. AFFINATA IN BOTTIGLIA, FORMA SEDIMENTO NATURALE.",
        "FOUR PERSONALITIES, ONE IDENTITY. NOBILITY • STRENGTH • COURAGE — TWO LIONS, ONE STRENGTH.",
      ],
      imageSrc: BEER_PREVIEW_IMAGE,
    },
    {
      baseId: "FB-BEER-BLANCHE",
      baseSlug: "twolions-birra-blanche",
      name: "Two Lions Beer - BLANCHE",
      shortDescription:
        "33CL-50CL – ALC. 4,9% VOL. Territorio, eleganza e freschezza mediterranea. Birra bianca di grano duro sardo Senatore Cappelli.",
      fullDescription: [
        "33CL-50CL – ALC. 4,9% VOL.",
        "Territorio, eleganza e freschezza mediterranea.",
        "TWO LIONS BEER BLANCHE RACCHIUDE L'IDENTITÀ DELLA TERRA SARDA ATTRAVERSO L'IMPIEGO DEL PREGIATO GRANO DURO SENATORE CAPPELLI. LE SUE NOTE AGRUMATE, LA DELICATA EFFERVESCENZA E LA MORBIDEZZA AL PALATO ESPRIMONO UN CARATTERE ELEGANTE E AUTENTICAMENTE MEDITERRANEO.",
        "STILE: BLANCHE • BIRRA BIANCA DI GRANO DURO “SENATORE CAPPELLI” COLTIVATO IN SARDEGNA.",
        "CARATTERISTICHE: UN MIX DI PROFUMI DI FRUMENTO MACINATO E FRUTTA A PASTA BIANCA. AL GUSTO APPARE MORBIDA, CON UN'EFFERVESCENZA FINISSIMA E NOTE AGRUMATE E LEGGERMENTE ACIDULE. NON FILTRATA E NON PASTORIZZATA.",
        "CONSIGLIO DELLO CHEF: IDEALE IN ABBINAMENTO A PIATTI A BASE DI PESCE, CARPACCIO, OSTRICHE E SUSHI, ESALTANDONE IL SAPORE IODATO.",
        "TEMPERATURA DI SERVIZIO: 6–7 °C.",
        "BICCHIERE DI SERVIZIO: BICCHIERE ALTO DA BIRRA DI FRUMENTO (WEIZENGLASS).",
        "IBU (INDICE DI AMARO): 20.",
        "INGREDIENTI: ACQUA PURA DELLE SORGENTI DI S. PIETRO, MALTO D'ORZO E DI FRUMENTO, GRANO DURO “CAPPELLI”, LUPPOLO, LIEVITO, SPEZIE. MALTO D'ORZO DA FILIERA AGRICOLA SARDA.",
        "ALLERGENI: CONTIENE GLUTINE.",
        "TENERE LA BOTTIGLIA IN POSIZIONE VERTICALE LONTANO DA FONTI LUMINOSE E CONSERVARE IN LUOGO FRESCO. AFFINATA IN BOTTIGLIA, FORMA SEDIMENTO NATURALE.",
        "FOUR PERSONALITIES, ONE IDENTITY. NOBILITY • STRENGTH • COURAGE — TWO LIONS, ONE STRENGTH.",
      ],
      imageSrc: BEER_PREVIEW_IMAGE,
    },
    {
      baseId: "FB-BEER-WEISSE",
      baseSlug: "twolions-birra-weisse",
      name: "Two Lions Beer - WEISSE",
      shortDescription:
        "33CL-50CL – ALC. 5,1% VOL. Delicatezza, armonia e personalità. Birra bionda di frumento opalescente, non filtrata e non pastorizzata.",
      fullDescription: [
        "33CL-50CL – ALC. 5,1% VOL.",
        "Delicatezza, armonia e personalità.",
        "TWO LIONS BEER WEISSE ESPRIME LA RAFFINATEZZA DELLE BIRRE DI FRUMENTO ATTRAVERSO UN INCONTRO DI PROFUMI FRUTTATI, NOTE MALTATE E DELICATE SFUMATURE DI VANIGLIA. UNA BIRRA MORBIDA E AVVOLGENTE, CAPACE DI REGALARE UN'ESPERIENZA GUSTATIVA ARMONIOSA E DISTINTIVA.",
        "STILE: WEIZEN • BIRRA BIONDA DI FRUMENTO OPALESCENTE.",
        "CARATTERISTICHE: BIRRA MOLTO DELICATA E BEVERINA, CON NOTE FRUTTATE DI PESCA BIANCA MATURA E BISCOTTO ALLA BANANA, COMBINATE CON UNA FRAGRANZA MALTATA E NOTE LEGNOSE DI VANIGLIA. L'EFFERVESCENZA È MOLTO SOTTILE AL PALATO, CON UN FINALE DOLCE. NON FILTRATA E NON PASTORIZZATA.",
        "CONSIGLIO DELLO CHEF: ABBINAMENTO IDEALE CON PIATTI FRESCHI E SEMPLICI, COME INSALATE DI PASTA, DI RISO E DI MARE.",
        "TEMPERATURA DI SERVIZIO: 6–7 °C.",
        "BICCHIERE DI SERVIZIO: BICCHIERE ALTO DA BIRRA DI FRUMENTO (WEIZENGLASS).",
        "IBU (INDICE DI AMARO): 20.",
        "INGREDIENTI: ACQUA PURA DALLE SORGENTI DI S. PIETRO, MALTO D'ORZO E DI FRUMENTO, LUPPOLO, LIEVITO. MALTO D'ORZO DA FILIERA AGRICOLA SARDA.",
        "ALLERGENI: CONTIENE GLUTINE.",
        "TENERE LA BOTTIGLIA IN POSIZIONE VERTICALE LONTANO DA FONTI LUMINOSE E CONSERVARE IN LUOGO FRESCO. AFFINATA IN BOTTIGLIA, FORMA SEDIMENTO NATURALE.",
        "FOUR PERSONALITIES, ONE IDENTITY. NOBILITY • STRENGTH • COURAGE — TWO LIONS, ONE STRENGTH.",
      ],
      imageSrc: BEER_PREVIEW_IMAGE,
    },
    {
      baseId: "FB-BEER-IPA",
      baseSlug: "twolions-birra-lpa",
      aliases: ["twolions-birra-ipa"],
      name: "Two Lions Beer - IPA",
      shortDescription:
        "33CL-50CL – ALC. 6,8% VOL. Forza, intensità e carattere. Birra rossa ad alta fermentazione, non filtrata, con note di bacche rosse e luppolo.",
      fullDescription: [
        "33CL-50CL – ALC. 6,8% VOL.",
        "Forza, intensità e carattere.",
        "TWO LIONS BEER IPA È L'ESPRESSIONE DI UNA PERSONALITÀ DECISA E INCONFONDIBILE. I PROFUMI DI BACCHE ROSSE, LE NOTE TOSTATE E AGRUMATE E L'INTENSITÀ DEL LUPPOLO DANNO VITA A UNA BIRRA DAL CARATTERE FORTE, DEDICATA A CHI AMA SCOPRIRE SAPORI INTENSI E RICCHI DI PERSONALITÀ.",
        "STILE: IPA (INDIA PALE ALE) • BIRRA ROSSA AD ALTA FERMENTAZIONE.",
        "CARATTERISTICHE: BIRRA DI BUON CORPO, CON PROFUMI DI BACCHE ROSSE E NOTE DI LUPPOLO FRESCO. AL GUSTO, SENTORI TOSTATI E AGRUMATI, CON UN FINALE LUPPOLATO CHE PULISCE IL PALATO. NON FILTRATA E NON PASTORIZZATA.",
        "CONSIGLIO DELLO CHEF: OTTIMA IN OGNI OCCASIONE, ACCOMPAGNA BENE PIATTI A BASE DI CARNE ROSSA ALLA GRIGLIA O ARROSTO.",
        "TEMPERATURA DI SERVIZIO: 8–9 °C.",
        "BICCHIERE DI SERVIZIO: CALICE BALLON.",
        "IBU (INDICE DI AMARO): 60.",
        "INGREDIENTI: ACQUA DALLE SORGENTI DI S. PIETRO, MALTO D'ORZO, LUPPOLO, LIEVITO. MALTO D'ORZO DA FILIERA AGRICOLA SARDA.",
        "ALLERGENI: CONTIENE GLUTINE.",
        "TENERE LA BOTTIGLIA IN POSIZIONE VERTICALE LONTANO DA FONTI LUMINOSE E CONSERVARE IN LUOGO FRESCO. AFFINATA IN BOTTIGLIA, FORMA SEDIMENTO NATURALE.",
        "FOUR PERSONALITIES, ONE IDENTITY. NOBILITY • STRENGTH • COURAGE — TWO LIONS, ONE STRENGTH.",
      ],
      imageSrc: BEER_PREVIEW_IMAGE,
    },
  ],
  en: [
    {
      baseId: "FB-BEER-LAGER",
      baseSlug: "twolions-birra-lager",
      name: "Two Lions Beer - LAGER CHIARA",
      shortDescription:
        "33CL-50CL – ALC. 4.7% VOL. Freshness, balance and authenticity. Raw, unfiltered bottom-fermented craft pale beer brewed in Sardinia.",
      fullDescription: [
        "33CL-50CL – ALC. 4.7% VOL.",
        "Freshness, balance and authenticity.",
        "TWO LIONS BEER PALE LAGER IS BORN FROM THE UNION OF BREWING TRADITION AND THE AUTHENTICITY OF SARDINIA. A CRAFT BEER WITH A FRESH, HARMONIOUS AND BALANCED CHARACTER, CREATED TO ACCOMPANY MOMENTS OF CONVIVIALITY AND THE PLEASURE OF BEING TOGETHER.",
        "STYLE: LAGER • PALE BOTTOM-FERMENTED BEER.",
        "CHARACTERISTICS: BOTTOM-FERMENTED CRAFT PALE BEER, RAW, UNFILTERED AND UNPASTEURISED, BREWED WITH SELECTED INGREDIENTS GROWN IN SARDINIA.",
        "CHEF'S RECOMMENDATION: HIGHLY VERSATILE, IDEAL AS AN APERITIF AND PAIRS WELL WITH PIZZA, SARDINIAN ARTISAN CURED MEATS AND CHEESES, AND RUSTIC BREAD TOASTS SERVED WITH VEGETABLE SPREADS.",
        "SERVING TEMPERATURE: 6–7 °C.",
        "GLASSWARE: BEER MUG.",
        "IBU (INTERNATIONAL BITTERNESS UNITS): 30.",
        "INGREDIENTS: PURE WATER FROM THE S. PIETRO SPRINGS, SARDINIAN BARLEY MALT, HOPS, YEAST.",
        "ALLERGENS: CONTAINS GLUTEN.",
        "KEEP THE BOTTLE UPRIGHT, AWAY FROM LIGHT, AND STORE IN A COOL PLACE. BOTTLE-CONDITIONED, IT FORMS A NATURAL SEDIMENT.",
        "FOUR PERSONALITIES, ONE IDENTITY. NOBILITY • STRENGTH • COURAGE — TWO LIONS, ONE STRENGTH.",
      ],
      imageSrc: BEER_PREVIEW_IMAGE,
    },
    {
      baseId: "FB-BEER-BLANCHE",
      baseSlug: "twolions-birra-blanche",
      name: "Two Lions Beer - BLANCHE",
      shortDescription:
        "33CL-50CL – ALC. 4.9% VOL. Local heritage, elegance and Mediterranean freshness. White beer made with Sardinian Senatore Cappelli durum wheat.",
      fullDescription: [
        "33CL-50CL – ALC. 4.9% VOL.",
        "Local heritage, elegance and Mediterranean freshness.",
        "TWO LIONS BEER BLANCHE CAPTURES THE IDENTITY OF SARDINIA THROUGH THE USE OF PREMIUM SENATORE CAPPELLI DURUM WHEAT. ITS CITRUS NOTES, DELICATE EFFERVESCENCE AND SMOOTH PALATE EXPRESS AN ELEGANT AND AUTHENTICALLY MEDITERRANEAN CHARACTER.",
        "STYLE: BLANCHE • WHITE BEER MADE WITH “SENATORE CAPPELLI” DURUM WHEAT GROWN IN SARDINIA.",
        "CHARACTERISTICS: A BLEND OF GROUND WHEAT AND WHITE-FLESHED FRUIT AROMAS. SOFT ON THE PALATE, WITH VERY FINE EFFERVESCENCE AND CITRUSY, SLIGHTLY TART NOTES. UNFILTERED AND UNPASTEURISED.",
        "CHEF'S RECOMMENDATION: IDEAL WITH FISH DISHES, CARPACCIO, OYSTERS AND SUSHI, ENHANCING THEIR BRINY FLAVOUR.",
        "SERVING TEMPERATURE: 6–7 °C.",
        "GLASSWARE: TRADITIONAL WHEAT BEER GLASS (WEIZEN GLASS).",
        "IBU (INTERNATIONAL BITTERNESS UNITS): 20.",
        "INGREDIENTS: PURE WATER FROM THE S. PIETRO SPRINGS, BARLEY AND WHEAT MALT, “CAPPELLI” DURUM WHEAT, HOPS, YEAST, SPICES. BARLEY MALT FROM THE SARDINIAN AGRICULTURAL SUPPLY CHAIN.",
        "ALLERGENS: CONTAINS GLUTEN.",
        "KEEP THE BOTTLE UPRIGHT, AWAY FROM LIGHT, AND STORE IN A COOL PLACE. BOTTLE-CONDITIONED, IT FORMS A NATURAL SEDIMENT.",
        "FOUR PERSONALITIES, ONE IDENTITY. NOBILITY • STRENGTH • COURAGE — TWO LIONS, ONE STRENGTH.",
      ],
      imageSrc: BEER_PREVIEW_IMAGE,
    },
    {
      baseId: "FB-BEER-WEISSE",
      baseSlug: "twolions-birra-weisse",
      name: "Two Lions Beer - WEISSE",
      shortDescription:
        "33CL-50CL – ALC. 5.1% VOL. Delicacy, harmony and personality. Opalescent pale wheat beer, unfiltered and unpasteurised.",
      fullDescription: [
        "33CL-50CL – ALC. 5.1% VOL.",
        "Delicacy, harmony and personality.",
        "TWO LIONS BEER WEISSE EXPRESSES THE REFINEMENT OF WHEAT BEERS THROUGH A COMBINATION OF FRUITY AROMAS, MALTY NOTES AND DELICATE HINTS OF VANILLA. A SMOOTH AND WELL-ROUNDED BEER, OFFERING A HARMONIOUS AND DISTINCTIVE TASTING EXPERIENCE.",
        "STYLE: WEIZEN • OPALESCENT PALE WHEAT BEER.",
        "CHARACTERISTICS: A VERY DELICATE, EASY-DRINKING BEER WITH FRUITY NOTES OF RIPE WHITE PEACH AND BANANA BISCUIT, COMBINED WITH A MALTY AROMA AND WOODY VANILLA NOTES. GENTLE EFFERVESCENCE MAKES IT SOFT ON THE PALATE, WITH A SWEET FINISH. UNFILTERED AND UNPASTEURISED.",
        "CHEF'S RECOMMENDATION: IDEAL WITH FRESH, SIMPLE DISHES SUCH AS PASTA, RICE AND SEAFOOD SALADS.",
        "SERVING TEMPERATURE: 6–7 °C.",
        "GLASSWARE: TRADITIONAL WHEAT BEER GLASS (WEIZEN GLASS).",
        "IBU (INTERNATIONAL BITTERNESS UNITS): 20.",
        "INGREDIENTS: PURE WATER FROM THE S. PIETRO SPRINGS, BARLEY AND WHEAT MALT, HOPS, YEAST. BARLEY MALT FROM THE SARDINIAN AGRICULTURAL SUPPLY CHAIN.",
        "ALLERGENS: CONTAINS GLUTEN.",
        "KEEP THE BOTTLE UPRIGHT, AWAY FROM LIGHT, AND STORE IN A COOL PLACE. BOTTLE-CONDITIONED, IT FORMS A NATURAL SEDIMENT.",
        "FOUR PERSONALITIES, ONE IDENTITY. NOBILITY • STRENGTH • COURAGE — TWO LIONS, ONE STRENGTH.",
      ],
      imageSrc: BEER_PREVIEW_IMAGE,
    },
    {
      baseId: "FB-BEER-IPA",
      baseSlug: "twolions-birra-lpa",
      aliases: ["twolions-birra-ipa"],
      name: "Two Lions Beer - IPA",
      shortDescription:
        "33CL-50CL – ALC. 6.8% VOL. Strength, intensity and character. Top-fermented red IPA with red berry aromas and toasted citrus notes.",
      fullDescription: [
        "33CL-50CL – ALC. 6.8% VOL.",
        "Strength, intensity and character.",
        "TWO LIONS BEER IPA IS THE EXPRESSION OF A BOLD AND UNMISTAKABLE PERSONALITY. RED BERRY AROMAS, TOASTED AND CITRUS NOTES, AND THE INTENSITY OF HOPS CREATE A BEER WITH A STRONG CHARACTER, DEDICATED TO THOSE WHO ENJOY DISCOVERING INTENSE AND DISTINCTIVE FLAVOURS.",
        "STYLE: IPA (INDIA PALE ALE) • TOP-FERMENTED RED BEER.",
        "CHARACTERISTICS: A BEER WITH GOOD BODY, RED BERRY AROMAS AND NOTES OF FRESH HOPS. TOASTED AND CITRUS NOTES ON THE PALATE, WITH A HOPPY FINISH THAT CLEANSES THE PALATE. UNFILTERED AND UNPASTEURISED.",
        "CHEF'S RECOMMENDATION: SUITABLE FOR ANY OCCASION, IT PAIRS WELL WITH GRILLED OR ROASTED RED MEAT.",
        "SERVING TEMPERATURE: 8–9 °C.",
        "GLASSWARE: BALLOON GLASS.",
        "IBU (INTERNATIONAL BITTERNESS UNITS): 60.",
        "INGREDIENTS: WATER FROM THE S. PIETRO SPRINGS, BARLEY MALT, HOPS, YEAST. BARLEY MALT FROM THE SARDINIAN AGRICULTURAL SUPPLY CHAIN.",
        "ALLERGENS: CONTAINS GLUTEN.",
        "KEEP THE BOTTLE UPRIGHT, AWAY FROM LIGHT, AND STORE IN A COOL PLACE. BOTTLE-CONDITIONED, IT FORMS A NATURAL SEDIMENT.",
        "FOUR PERSONALITIES, ONE IDENTITY. NOBILITY • STRENGTH • COURAGE — TWO LIONS, ONE STRENGTH.",
      ],
      imageSrc: BEER_PREVIEW_IMAGE,
    },
  ],
};

const ACTIVE_STATIC_BEER_SLUGS = new Set([
  "twolions-birra-lager",
  "twolions-birra-blanche",
  "twolions-birra-weisse",
  "twolions-birra-lpa",
]);

function buildBeerProducts(
  lang: "it" | "en",
  onlyActive = false
): StoreProduct[] {
  const categoryLabel = lang === "it" ? "Birra" : "Beer";
  const source = onlyActive
    ? beerCopy[lang].filter((beer) =>
        ACTIVE_STATIC_BEER_SLUGS.has(beer.baseSlug)
      )
    : beerCopy[lang];

  return source.map((beer) => {
    const formats: StoreProductFormat[] = [
      {
        id: `${beer.baseId}-33CL`,
        slug: `${beer.baseSlug}-33cl`,
        label: "33 cl",
        price: "00,00€",
        amountCents: 0,
        isDiscounted: false,
        inStock: false,
        quantity: 0,
      },
      {
        id: `${beer.baseId}-50CL`,
        slug: `${beer.baseSlug}-50cl`,
        label: "50 cl",
        price: "00,00€",
        amountCents: 0,
        isDiscounted: false,
        inStock: false,
        quantity: 0,
      },
    ];

    return {
      id: beer.baseId,
      slug: beer.baseSlug,
      category: categoryLabel,
      name: beer.name,
      amountCents: 0,
      price: "00,00€",
      isDiscounted: false,
      shortDescription: beer.shortDescription,
      fullDescription: beer.fullDescription,
      imageSrc: beer.imageSrc,
      imageAlt: beer.name,
      formats,
      inStock: false,
      quantity: 0,
    };
  });
}

export const storePageContent: Record<"it" | "en", StorePageContent> = {
  it: {
    allProductsLabel: "Tutti",
    discountsLabel: "Sconti",
    resultsLabel: "prodotti",
    emptyLabel: "Nessun prodotto disponibile per questo filtro.",
    addToCartLabel: "Acquista",
    addedToCartLabel: "Aggiunto",
    openProductLabel: "Vedi prodotto",
    chooseFormatLabel: "Acquista",
    formatLabel: "Formato",
    backToStoreLabel: "Torna allo store",
    detailLabel: "Descrizione completa",
    cartTitle: "Carrello",
    emptyCartLabel: "Il carrello è vuoto.",
    checkoutLabel: "Procedi al pagamento",
    quantityLabel: "Qta",
    totalLabel: "Totale",
    cartAriaLabel: "Apri il carrello",
    removeFromCartLabel: "Rimuovi",
    checkoutTitle: "Checkout",
    checkoutEmptyLabel: "Aggiungi prodotti al carrello per procedere.",
    sortLabel: "Ordina per",
    filterLabel: "Filtra per",
    sortOptions: {
      priceAsc: "Prezzo crescente",
      priceDesc: "Prezzo decrescente",
      nameAsc: "Nome A-Z",
    },
    categories: ["Birra"],
    products: buildBeerProducts("it", true),
    templateProducts: buildBeerProducts("it", false),
  },
  en: {
    allProductsLabel: "All",
    discountsLabel: "Discounts",
    resultsLabel: "products",
    emptyLabel: "No products are available for this filter.",
    addToCartLabel: "Buy now",
    addedToCartLabel: "Added",
    openProductLabel: "View product",
    chooseFormatLabel: "Buy now",
    formatLabel: "Size",
    backToStoreLabel: "Back to store",
    detailLabel: "Full description",
    cartTitle: "Cart",
    emptyCartLabel: "Your cart is empty.",
    checkoutLabel: "Proceed to payment",
    quantityLabel: "Qty",
    totalLabel: "Total",
    cartAriaLabel: "Open cart",
    removeFromCartLabel: "Remove",
    checkoutTitle: "Checkout",
    checkoutEmptyLabel: "Add products to the cart to continue.",
    sortLabel: "Sort by",
    filterLabel: "Filter by",
    sortOptions: {
      priceAsc: "Price low to high",
      priceDesc: "Price high to low",
      nameAsc: "Name A-Z",
    },
    categories: ["Beer"],
    products: buildBeerProducts("en", true),
    templateProducts: buildBeerProducts("en", false),
  },
};

export function getStoreProduct(lang: "it" | "en", slug: string) {
  const s = slug.toLowerCase();
  if (s.includes("twolions-birra-ipa")) {
    return storePageContent[lang].products.find(
      (product) => product.slug === "twolions-birra-lpa"
    );
  }
  return (
    storePageContent[lang].products.find(
      (product) => product.slug.toLowerCase() === s
    ) ||
    storePageContent[lang].products.find((product) =>
      product.formats?.some((f) => f.slug.toLowerCase() === s)
    )
  );
}
