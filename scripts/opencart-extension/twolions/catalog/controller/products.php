<?php
namespace Opencart\Catalog\Controller\Extension\Twolions;

class Products extends \Opencart\System\Engine\Controller {
    private const API_SECRET_KEY = 'TwoLions_LiveSecret_2026_KeySecure';

    public function index(): void {
        // Headers CORS & JSON
        $this->response->addHeader('Access-Control-Allow-Origin: *');
        $this->response->addHeader('Access-Control-Allow-Methods: GET, OPTIONS');
        $this->response->addHeader('Access-Control-Allow-Headers: Content-Type, Authorization');
        $this->response->addHeader('Content-Type: application/json; charset=utf-8');

        if ($this->request->server['REQUEST_METHOD'] === 'OPTIONS') {
            $this->response->setOutput(json_encode(['status' => 'ok']));
            return;
        }

        // Verifica Chiave API (Bearer token o ?key=)
        $authHeader = '';
        if (isset($this->request->server['HTTP_AUTHORIZATION'])) {
            $authHeader = trim($this->request->server['HTTP_AUTHORIZATION']);
        } elseif (isset($this->request->server['REDIRECT_HTTP_AUTHORIZATION'])) {
            $authHeader = trim($this->request->server['REDIRECT_HTTP_AUTHORIZATION']);
        }

        $providedKey = '';
        if (preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
            $providedKey = $matches[1];
        } elseif (isset($this->request->get['key'])) {
            $providedKey = (string)$this->request->get['key'];
        }

        if ($providedKey !== self::API_SECRET_KEY) {
            $this->response->addHeader($this->request->server['SERVER_PROTOCOL'] . ' 401 Unauthorized');
            $this->response->setOutput(json_encode([
                'success' => false,
                'error'   => 'Unauthorized: Invalid API Key'
            ], JSON_UNESCAPED_UNICODE));
            return;
        }

        // Parametri richiesta
        $filterCategory = isset($this->request->get['category']) ? trim((string)$this->request->get['category']) : '';
        $filterSlug     = isset($this->request->get['slug']) ? trim((string)$this->request->get['slug']) : '';
        $langCode       = isset($this->request->get['lang']) ? strtolower(trim((string)$this->request->get['lang'])) : 'it';

        // Ricerca lingua
        $languageId = (int)$this->config->get('config_language_id');
        $langQuery = $this->db->query("SELECT language_id FROM `" . DB_PREFIX . "language` WHERE code LIKE '" . $this->db->escape(($langCode === 'en' ? 'en%' : 'it%')) . "' LIMIT 1");
        if ($langQuery->num_rows) {
            $languageId = (int)$langQuery->row['language_id'];
        }

        // Estrazione prodotti
        $sql = "
            SELECT 
                p.product_id,
                p.model,
                p.sku,
                p.ean,
                p.price,
                p.quantity,
                p.image,
                p.status,
                pd.name,
                pd.description,
                pd.meta_title,
                pd.meta_description,
                cd.name AS category_name,
                c.category_id
            FROM `" . DB_PREFIX . "product` p
            INNER JOIN `" . DB_PREFIX . "product_description` pd 
                ON (p.product_id = pd.product_id AND pd.language_id = '" . (int)$languageId . "')
            LEFT JOIN `" . DB_PREFIX . "product_to_category` p2c 
                ON (p.product_id = p2c.product_id)
            LEFT JOIN `" . DB_PREFIX . "category` c 
                ON (p2c.category_id = c.category_id)
            LEFT JOIN `" . DB_PREFIX . "category_description` cd 
                ON (c.category_id = cd.category_id AND cd.language_id = '" . (int)$languageId . "')
            WHERE p.status = 1
        ";

        if ($filterCategory !== '' && strtolower($filterCategory) !== 'all') {
            $cleanCat = str_replace('-', '%', strtolower($filterCategory));
            $escapedCleanCat = $this->db->escape($cleanCat);
            $escapedRawCat = $this->db->escape(strtolower($filterCategory));
            $sql .= " AND (
                LOWER(REPLACE(cd.name, '&', 'and')) LIKE '%" . $escapedCleanCat . "%'
                OR LOWER(cd.name) LIKE '%" . $escapedRawCat . "%'
                OR EXISTS (
                    SELECT 1
                    FROM `" . DB_PREFIX . "category_path` cp
                    INNER JOIN `" . DB_PREFIX . "category_description` cpd
                        ON (cp.path_id = cpd.category_id AND cpd.language_id = '" . (int)$languageId . "')
                    WHERE cp.category_id = c.category_id
                      AND (
                          LOWER(REPLACE(cpd.name, '&', 'and')) LIKE '%" . $escapedCleanCat . "%'
                          OR LOWER(cpd.name) LIKE '%" . $escapedRawCat . "%'
                      )
                )
            ) ";
        }

        $sql .= " ORDER BY p.sort_order ASC, p.product_id DESC, c.parent_id DESC";

        $query = $this->db->query($sql);
        $rows = $query->rows;

        // Estrazione SEO URL
        $productIds = array_unique(array_column($rows, 'product_id'));
        $seoUrls = [];
        if (!empty($productIds)) {
            $inClause = implode(',', array_map('intval', $productIds));
            try {
                $seoQuery = $this->db->query("SELECT `value`, `keyword` FROM `" . DB_PREFIX . "seo_url` WHERE `key` = 'product_id' AND `value` IN (" . $inClause . ")");
                foreach ($seoQuery->rows as $sRow) {
                    $seoUrls[(int)$sRow['value']] = $sRow['keyword'];
                }
            } catch (\Throwable $t) {
                // Ignore fallback
            }
        }

        // Estrazione Opzioni (es. Formato: 50 ml, 10 ml)
        $productOptions = [];
        if (!empty($productIds)) {
            try {
                $optQuery = $this->db->query("
                    SELECT 
                        pov.product_id,
                        pov.product_option_value_id,
                        pov.quantity,
                        pov.price,
                        pov.price_prefix,
                        ovd.name AS option_name,
                        od.name AS group_name
                    FROM `" . DB_PREFIX . "product_option_value` pov
                    INNER JOIN `" . DB_PREFIX . "option_value_description` ovd 
                        ON (pov.option_value_id = ovd.option_value_id AND ovd.language_id = '" . (int)$languageId . "')
                    INNER JOIN `" . DB_PREFIX . "option_description` od 
                        ON (pov.option_id = od.option_id AND od.language_id = '" . (int)$languageId . "')
                    WHERE pov.product_id IN (" . $inClause . ")
                    ORDER BY pov.product_id ASC, pov.product_option_value_id ASC
                ");
                foreach ($optQuery->rows as $optRow) {
                    $pid = (int)$optRow['product_id'];
                    $productOptions[$pid][] = $optRow;
                }
            } catch (\Throwable $t) {
                // Ignore fallback
            }
        }

        $httpServer = defined('HTTP_SERVER') ? rtrim(HTTP_SERVER, '/') . '/' : 'https://shop.twolionsinternational.com/';
        $formattedProducts = [];
        $seen = [];

        foreach ($rows as $row) {
            $pId = (int)$row['product_id'];
            if (isset($seen[$pId])) continue;
            $seen[$pId] = true;

            $slug = isset($seoUrls[$pId]) && !empty($seoUrls[$pId])
                ? (string)$seoUrls[$pId]
                : strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', (!empty($row['name']) ? $row['name'] : $row['model'])), '-'));

            if ($filterSlug !== '' && $slug !== $filterSlug) {
                continue;
            }

            $rawPrice = (float)$row['price'];
            $amountCents = (int)round($rawPrice * 100);
            $priceFormatted = ($amountCents === 0) 
                ? "00,00€" 
                : number_format($rawPrice, 2, ',', '.') . "€";

            $plainDesc = trim(strip_tags(html_entity_decode((string)$row['description'], ENT_QUOTES, 'UTF-8')));
            $paragraphs = array_filter(array_map('trim', explode("\n", $plainDesc)), fn($p) => strlen($p) > 0);
            if (empty($paragraphs)) {
                $paragraphs = [$plainDesc];
            }

            $shortDesc = !empty($row['meta_description']) 
                ? trim($row['meta_description']) 
                : (isset($paragraphs[0]) ? mb_substr($paragraphs[0], 0, 160) . '...' : '');

            $imageSrc = '';
            if (!empty($row['image'])) {
                $imageSrc = $httpServer . 'image/' . ltrim($row['image'], '/');
            } else {
                if (stripos($slug, 'birra') !== false || stripos($slug, 'beer') !== false || stripos($row['name'], 'beer') !== false) {
                    $imageSrc = '/Food&Beverage/birra_sfondo_mare.png';
                } elseif (stripos($slug, 'two-lions') !== false || stripos($slug, 'for-man') !== false) {
                    $imageSrc = '/Parfum_Bottles/TwoLions_forMan.jpg';
                } elseif (stripos($slug, 'pour-homme') !== false) {
                    $imageSrc = '/Parfum_Bottles/Cagliari_pourHomme.jpeg';
                } elseif (stripos($slug, 'unisex') !== false) {
                    $imageSrc = '/Parfum_Bottles/Cagliari_unisex.jpeg';
                } elseif (stripos($slug, 'pour-femme') !== false) {
                    $imageSrc = '/Parfum_Bottles/Cagliari_pourFemme.jpeg';
                } else {
                    $imageSrc = '/Food&Beverage/cibo.png';
                }
            }

            $eanValue = trim((string)($row['ean'] ?? ''));

            // Costruzione opzioni formato (es. 50 ml, 10 ml o 33cl, 50cl)
            $formats = [];
            if (!empty($productOptions[$pId])) {
                foreach ($productOptions[$pId] as $opt) {
                    $optLabel = trim((string)$opt['option_name']);
                    $optPriceOffset = (float)$opt['price'];
                    $finalPrice = ($opt['price_prefix'] === '-') 
                        ? ($rawPrice - $optPriceOffset) 
                        : ($rawPrice + $optPriceOffset);
                    $finalCents = (int)round($finalPrice * 100);
                    $optPriceFormatted = ($finalCents === 0) 
                        ? "00,00€" 
                        : number_format($finalPrice, 2, ',', '.') . "€";
                    $optSlugPart = strtolower(trim(preg_replace('/[^A-Za-z0-9]+/', '', $optLabel)));

                    $formatItem = [
                        'id'           => (!empty($row['model']) ? (string)$row['model'] : 'PROD-' . $pId) . '-' . strtoupper($optSlugPart),
                        'slug'         => $slug . '-' . $optSlugPart,
                        'label'        => $optLabel,
                        'price'        => $optPriceFormatted,
                        'amountCents'  => $finalCents,
                        'isDiscounted' => false,
                        'inStock'      => ((int)$opt['quantity'] > 0),
                        'quantity'     => (int)$opt['quantity']
                    ];
                    if ($eanValue !== '') {
                        $formatItem['ean'] = $eanValue;
                    }
                    $formats[] = $formatItem;
                }
            }

            $categoryName = !empty($row['category_name']) ? $row['category_name'] : 'Parfum';

            $productItem = [
                'id'               => !empty($row['model']) ? (string)$row['model'] : 'PROD-' . $pId,
                'productId'        => $pId,
                'slug'             => $slug,
                'category'         => $categoryName,
                'name'             => (string)$row['name'],
                'amountCents'      => $amountCents,
                'price'            => $priceFormatted,
                'isDiscounted'     => false,
                'shortDescription' => $shortDesc,
                'fullDescription'  => array_values($paragraphs),
                'imageSrc'         => $imageSrc,
                'imageAlt'         => (string)$row['name'],
                'formats'          => !empty($formats) ? $formats : null,
                'quantity'         => (int)$row['quantity'],
                'inStock'          => ((int)$row['quantity'] > 0),
                'model'            => (string)$row['model']
            ];
            if ($eanValue !== '') {
                $productItem['ean'] = $eanValue;
            }
            $formattedProducts[] = $productItem;
        }

        // Ordinamento rigoroso per la categoria Parfum o Food & Beverage (Birra)
        if ($filterCategory === '' || stripos($filterCategory, 'parfum') !== false) {
            usort($formattedProducts, function($a, $b) {
                $getOrder = function($item) {
                    $n = strtolower($item['name'] ?? '');
                    $s = strtolower($item['slug'] ?? '');
                    if (stripos($n, 'femme') !== false || stripos($s, 'femme') !== false) return 1;
                    if (stripos($n, 'homme') !== false || stripos($s, 'homme') !== false) return 2;
                    if (stripos($n, 'unisex') !== false || stripos($s, 'unisex') !== false) return 3;
                    if (stripos($n, 'two lions') !== false || stripos($s, 'two-lions') !== false || stripos($n, 'man') !== false) return 4;
                    return 99;
                };
                return $getOrder($a) - $getOrder($b);
            });
        } elseif (stripos($filterCategory, 'food') !== false || stripos($filterCategory, 'birr') !== false || stripos($filterCategory, 'beer') !== false) {
            usort($formattedProducts, function($a, $b) {
                $getOrder = function($item) {
                    $n = strtolower($item['name'] ?? '');
                    $s = strtolower($item['slug'] ?? '');
                    if (stripos($n, 'lager') !== false || stripos($n, 'lagher') !== false || stripos($s, 'lager') !== false) return 1;
                    if (stripos($n, 'blanche') !== false || stripos($n, 'white') !== false || stripos($s, 'blanche') !== false) return 2;
                    if (stripos($n, 'weisse') !== false || stripos($n, 'wheat') !== false || stripos($s, 'weisse') !== false) return 3;
                    if (stripos($n, 'ipa') !== false || stripos($n, 'pale ale') !== false || stripos($s, 'lpa') !== false) return 4;
                    return 99;
                };
                return $getOrder($a) - $getOrder($b);
            });
        }

        $this->response->setOutput(json_encode([
            'success'  => true,
            'category' => $filterCategory,
            'count'    => count($formattedProducts),
            'products' => $formattedProducts
        ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    }
}
