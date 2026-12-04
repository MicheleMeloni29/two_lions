import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  const vars = {};
  if (!existsSync(envPath)) return vars;

  const content = readFileSync(envPath, "utf-8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    val = val
      .replace(/;+$/, "")
      .replace(/^["']|["']$/g, "")
      .replace(/;+$/, "")
      .trim();
    vars[key] = val;
  }
  return vars;
}

function escapePhpSingleQuoted(str) {
  return String(str ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'");
}

function generateContactPhp(config) {
  const smtpHost = escapePhpSingleQuoted(config.smtpHost);
  const smtpPort = Number(config.smtpPort) || 465;
  const smtpUser = escapePhpSingleQuoted(config.smtpUser);
  const smtpPass = escapePhpSingleQuoted(config.smtpPass);
  const contactEmailTo = escapePhpSingleQuoted(config.contactEmailTo);
  const contactEmailFrom = escapePhpSingleQuoted(config.contactEmailFrom);

  return `<?php
/**
 * Two Lions International - Native Contact Form Mailer (Mailcow / Apache)
 * Generato automaticamente da npm run build:static
 */

declare(strict_types=1);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');

if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Metodo non consentito. Usa POST.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$SMTP_HOST = '${smtpHost}';
$SMTP_PORT = ${smtpPort};
$SMTP_USER = '${smtpUser}';
$SMTP_PASS = '${smtpPass}';
$CONTACT_EMAIL_TO = '${contactEmailTo}';
$CONTACT_EMAIL_FROM = '${contactEmailFrom}';

$rawInput = file_get_contents('php://input');
$payload = json_decode($rawInput ?: '', true);

if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(['error' => 'Richiesta non valida o formato JSON errato.'], JSON_UNESCAPED_UNICODE);
    exit;
}

// Honeypot anti-spam
$website = isset($payload['website']) ? trim((string)$payload['website']) : '';
if ($website !== '') {
    echo json_encode(['ok' => true, 'spam_filtered' => true], JSON_UNESCAPED_UNICODE);
    exit;
}

$name = isset($payload['name']) ? trim((string)$payload['name']) : '';
$email = isset($payload['email']) ? trim((string)$payload['email']) : '';
$subject = isset($payload['subject']) ? trim((string)$payload['subject']) : '';
$message = isset($payload['message']) ? trim((string)$payload['message']) : '';

if ($name === '' || $email === '' || $subject === '' || $message === '') {
    http_response_code(400);
    echo json_encode([
        'error' => 'Tutti i campi obbligatori (nome, email, oggetto, messaggio) devono essere compilati.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode([
        'error' => "L'indirizzo email inserito non è valido."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

function escape_html(string $val): string {
    return htmlspecialchars($val, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

try {
    $tz = new DateTimeZone('Europe/Rome');
    $now = new DateTime('now', $tz);
    $receivedAt = $now->format('d/m/Y, H:i');
    $rfcDate = $now->format(DateTime::RFC2822);
} catch (Throwable $e) {
    $receivedAt = date('d/m/Y, H:i');
    $rfcDate = date('r');
}

$formattedSubject = "[Two Lions Contatti] {$subject} - da {$name}";
$safeSubject = escape_html($formattedSubject);
$safeName = escape_html($name);
$safeEmail = escape_html($email);
$safeUserSubject = escape_html($subject);
$safeMessage = escape_html($message);

$emailHtml = <<<HTML
<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{$safeSubject}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #f2f0ea; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1a1a1a; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 620px; margin: 0 auto; background-color: #ffffff; border: 1px solid #dfdbd2; border-radius: 8px; overflow: hidden; box-shadow: 0 6px 20px rgba(37, 30, 87, 0.08);">
    <tr>
      <td style="background-color: #ffffff; padding: 30px 24px 22px; text-align: center; border-bottom: 3px solid #b59a5a;">
        <img src="https://twolionsinternational.com/twoLions_logo.png" alt="Two Lions International" width="130" style="display: block; margin: 0 auto 12px; max-width: 130px; height: auto; border: 0;" />
        <span style="display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.28em; color: #b59a5a; font-weight: 700; margin-bottom: 4px;">Two Lions International</span>
        <h1 style="margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.04em; color: #251e57; text-transform: uppercase; font-family: 'Times New Roman', Georgia, serif;">Nuovo Messaggio dal Sito Web</h1>
      </td>
    </tr>
    <tr>
      <td style="padding: 32px 30px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px; border-collapse: collapse;">
          <tr>
            <td style="padding: 10px 0; width: 130px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.14em; color: #b59a5a; font-weight: 700; border-bottom: 1px solid #f0ede6;">Mittente:</td>
            <td style="padding: 10px 0; font-size: 15px; color: #251e57; font-weight: 700; border-bottom: 1px solid #f0ede6;">{$safeName}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.14em; color: #b59a5a; font-weight: 700; border-bottom: 1px solid #f0ede6;">Email:</td>
            <td style="padding: 10px 0; font-size: 15px; border-bottom: 1px solid #f0ede6;">
              <a href="mailto:{$safeEmail}" style="color: #251e57; text-decoration: underline; font-weight: 600;">{$safeEmail}</a>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.14em; color: #b59a5a; font-weight: 700; border-bottom: 1px solid #f0ede6;">Oggetto:</td>
            <td style="padding: 10px 0; font-size: 15px; color: #1f275c; font-weight: 600; border-bottom: 1px solid #f0ede6;">{$safeUserSubject}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.14em; color: #b59a5a; font-weight: 700;">Data e Ora:</td>
            <td style="padding: 10px 0; font-size: 13px; color: #68645e;">{$receivedAt} (CET)</td>
          </tr>
        </table>
        <div style="margin-top: 15px; margin-bottom: 24px;">
          <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.16em; color: #b59a5a; font-weight: 700; display: block; margin-bottom: 10px;">Testo del Messaggio:</span>
          <div style="background-color: #fbfaf8; border-left: 4px solid #b59a5a; border-radius: 0 4px 4px 0; padding: 18px 22px; font-size: 14px; color: #222222; white-space: pre-wrap; line-height: 1.65; border-top: 1px solid #f0ede6; border-right: 1px solid #f0ede6; border-bottom: 1px solid #f0ede6;">{$safeMessage}</div>
        </div>
        <div style="background-color: #f7f6f2; border: 1px solid #e7e3da; border-radius: 6px; padding: 16px 20px; font-size: 12px; color: #1f275c; line-height: 1.6;">
          <strong style="color: #251e57;">Come rispondere al mittente:</strong><br />
          Per rispondere a questo messaggio ti basta premere il pulsante <strong>&laquo;Rispondi&raquo;</strong> (↩) nella barra in alto della tua casella di posta: la tua risposta verrà indirizzata automaticamente a <strong>{$safeEmail}</strong> (tramite l'intestazione Reply-To).
        </div>
      </td>
    </tr>
    <tr>
      <td style="background-color: #f7f6f2; padding: 20px 30px; border-top: 1px solid #e7e3da; font-size: 11px; color: #888279; line-height: 1.6; text-align: center;">
        <span style="font-weight: 600; color: #251e57; text-transform: uppercase; letter-spacing: 0.08em;">Two Lions International Corporation</span><br />
        Questo messaggio è stato generato automaticamente dal form ufficiale di contatto del sito web.
      </td>
    </tr>
  </table>
</body>
</html>
HTML;

$emailText = implode("\\r\\n", [
    "Nuovo messaggio di contatto da: {$name} ({$email})",
    "Oggetto: {$subject}",
    "Ricevuto il: {$receivedAt}",
    "",
    "--- Messaggio ---",
    $message,
    "",
    "Per rispondere, scrivi direttamente a: {$email}",
]);

$boundary = '=_TwoLions_' . bin2hex(random_bytes(12));
$messageId = '<' . bin2hex(random_bytes(10)) . '.' . time() . '@twolionsinternational.com>';
$encodedSubject = '=?UTF-8?B?' . base64_encode($formattedSubject) . '?=';

$mimeBody = implode("\\r\\n", [
    "--{$boundary}",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    rtrim(chunk_split(base64_encode($emailText), 76, "\\r\\n")),
    "--{$boundary}",
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    rtrim(chunk_split(base64_encode($emailHtml), 76, "\\r\\n")),
    "--{$boundary}--",
    ""
]);

function smtp_read($fp): string {
    $data = '';
    while (!feof($fp)) {
        $line = fgets($fp, 515);
        if ($line === false) break;
        $data .= $line;
        if (isset($line[3]) && $line[3] === ' ') break;
    }
    return $data;
}

function smtp_cmd($fp, string $cmd): string {
    fwrite($fp, $cmd . "\\r\\n");
    return smtp_read($fp);
}

function smtp_code(string $resp): int {
    return (int)substr(trim($resp), 0, 3);
}

function build_full_data(string $fromHeader, string $to, string $replyToName, string $replyToEmail, string $encodedSubject, string $rfcDate, string $messageId, string $boundary, string $mimeBody): string {
    $encodedReplyName = '=?UTF-8?B?' . base64_encode($replyToName) . '?=';
    $headers = [
        "Date: {$rfcDate}",
        "Message-ID: {$messageId}",
        "From: {$fromHeader}",
        "To: <{$to}>",
        "Reply-To: {$encodedReplyName} <{$replyToEmail}>",
        "Subject: {$encodedSubject}",
        "MIME-Version: 1.0",
        "Content-Type: multipart/alternative; boundary=\\"{$boundary}\\"",
    ];
    $raw = implode("\\r\\n", $headers) . "\\r\\n\\r\\n" . $mimeBody;
    // Dot-stuffing per RFC 5321
    $raw = preg_replace('/^\\./m', '..', $raw);
    return $raw;
}

$fullData = build_full_data(
    $CONTACT_EMAIL_FROM,
    $CONTACT_EMAIL_TO,
    $name,
    $email,
    $encodedSubject,
    $rfcDate,
    $messageId,
    $boundary,
    $mimeBody
);

$errors = [];

// 1. Se SMTP_PASS è impostata, invio autenticato via SMTPS (porta 465 SSL)
if ($SMTP_PASS !== '') {
    $ctx = stream_context_create([
        'ssl' => [
            'verify_peer' => false,
            'verify_peer_name' => false,
            'allow_self_signed' => true,
        ]
    ]);
    $fp = @stream_socket_client(
        "ssl://{$SMTP_HOST}:{$SMTP_PORT}",
        $errno,
        $errstr,
        10,
        STREAM_CLIENT_CONNECT,
        $ctx
    );
    if ($fp) {
        stream_set_timeout($fp, 12);
        $greet = smtp_read($fp);
        if (smtp_code($greet) === 220) {
            smtp_cmd($fp, "EHLO twolionsinternational.com");
            $authResp = smtp_cmd($fp, "AUTH LOGIN");
            if (smtp_code($authResp) === 334) {
                smtp_cmd($fp, base64_encode($SMTP_USER));
                $passResp = smtp_cmd($fp, base64_encode($SMTP_PASS));
                if (smtp_code($passResp) === 235) {
                    $mailResp = smtp_cmd($fp, "MAIL FROM:<{$SMTP_USER}>");
                    $rcptResp = smtp_cmd($fp, "RCPT TO:<{$CONTACT_EMAIL_TO}>");
                    $dataResp = smtp_cmd($fp, "DATA");
                    if (smtp_code($dataResp) === 354) {
                        $sendResp = smtp_cmd($fp, $fullData . "\\r\\n.");
                        smtp_cmd($fp, "QUIT");
                        fclose($fp);
                        if (smtp_code($sendResp) === 250) {
                            echo json_encode(['ok' => true, 'method' => 'smtps_auth', 'messageId' => $messageId], JSON_UNESCAPED_UNICODE);
                            exit;
                        }
                        $errors[] = "SMTPS DATA failed: " . trim($sendResp);
                    } else {
                        $errors[] = "SMTPS RCPT/DATA failed: " . trim($rcptResp . ' ' . $dataResp);
                        fclose($fp);
                    }
                } else {
                    $errors[] = "SMTPS AUTH failed: " . trim($passResp);
                    fclose($fp);
                }
            } else {
                $errors[] = "SMTPS AUTH LOGIN unsupported: " . trim($authResp);
                fclose($fp);
            }
        } else {
            $errors[] = "SMTPS greeting failed: " . trim($greet);
            fclose($fp);
        }
    } else {
        $errors[] = "SMTPS connect failed: {$errstr} ({$errno})";
    }
}

// 2. Consegna diretta locale / MX su porta 25 (senza password, autorizzata da SPF ip4:2.47.51.216 / localhost)
$localHosts = ['127.0.0.1', $SMTP_HOST, 'localhost'];
$envelopeCandidates = [
    $SMTP_USER,
    'webform@twolionsinternational.com',
    $email
];

foreach ($localHosts as $host) {
    $ctx = stream_context_create([
        'ssl' => [
            'verify_peer' => false,
            'verify_peer_name' => false,
            'allow_self_signed' => true,
        ]
    ]);
    $fp = @stream_socket_client(
        "tcp://{$host}:25",
        $errno,
        $errstr,
        6,
        STREAM_CLIENT_CONNECT,
        $ctx
    );
    if (!$fp) {
        $errors[] = "Port 25 ({$host}) connect: {$errstr}";
        continue;
    }

    stream_set_timeout($fp, 10);
    $greet = smtp_read($fp);
    if (smtp_code($greet) !== 220) {
        fclose($fp);
        continue;
    }

    $ehlo = smtp_cmd($fp, "EHLO twolionsinternational.com");
    if (stripos($ehlo, 'STARTTLS') !== false) {
        $tlsResp = smtp_cmd($fp, "STARTTLS");
        if (smtp_code($tlsResp) === 220) {
            @stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
            smtp_cmd($fp, "EHLO twolionsinternational.com");
        }
    }

    foreach ($envelopeCandidates as $envFrom) {
        $mailResp = smtp_cmd($fp, "MAIL FROM:<{$envFrom}>");
        if (smtp_code($mailResp) !== 250) {
            smtp_cmd($fp, "RSET");
            continue;
        }
        $rcptResp = smtp_cmd($fp, "RCPT TO:<{$CONTACT_EMAIL_TO}>");
        if (smtp_code($rcptResp) !== 250 && smtp_code($rcptResp) !== 251) {
            $errors[] = "Port 25 ({$host}, from {$envFrom}) RCPT: " . trim($rcptResp);
            smtp_cmd($fp, "RSET");
            continue;
        }
        $dataResp = smtp_cmd($fp, "DATA");
        if (smtp_code($dataResp) === 354) {
            $fromHeaderToUse = ($envFrom === 'webform@twolionsinternational.com')
                ? "Two Lions International <webform@twolionsinternational.com>"
                : $CONTACT_EMAIL_FROM;
            $dataPayload = build_full_data(
                $fromHeaderToUse,
                $CONTACT_EMAIL_TO,
                $name,
                $email,
                $encodedSubject,
                $rfcDate,
                $messageId,
                $boundary,
                $mimeBody
            );
            $sendResp = smtp_cmd($fp, $dataPayload . "\\r\\n.");
            smtp_cmd($fp, "QUIT");
            fclose($fp);
            if (smtp_code($sendResp) === 250) {
                echo json_encode(['ok' => true, 'method' => "smtp25_{$host}", 'messageId' => $messageId], JSON_UNESCAPED_UNICODE);
                exit;
            }
            $errors[] = "Port 25 ({$host}) DATA: " . trim($sendResp);
            break 2;
        }
        smtp_cmd($fp, "RSET");
    }

    smtp_cmd($fp, "QUIT");
    fclose($fp);
}

// 3. Fallback nativo PHP mail() (sendmail / postfix locale)
if (function_exists('mail')) {
    $encodedReplyName = '=?UTF-8?B?' . base64_encode($name) . '?=';
    $mailHeaders = implode("\\r\\n", [
        "Date: {$rfcDate}",
        "Message-ID: {$messageId}",
        "From: {$CONTACT_EMAIL_FROM}",
        "Reply-To: {$encodedReplyName} <{$email}>",
        "MIME-Version: 1.0",
        "Content-Type: multipart/alternative; boundary=\\"{$boundary}\\"",
    ]);

    $sent = @mail($CONTACT_EMAIL_TO, $encodedSubject, $mimeBody, $mailHeaders, "-f{$SMTP_USER}");
    if (!$sent) {
        $sent = @mail($CONTACT_EMAIL_TO, $encodedSubject, $mimeBody, $mailHeaders);
    }
    if ($sent) {
        echo json_encode(['ok' => true, 'method' => 'php_mail', 'messageId' => $messageId], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $errors[] = "PHP mail() returned false";
}

http_response_code(502);
echo json_encode([
    'error' => 'Invio non riuscito tramite il mailserver.',
    'details' => $errors,
], JSON_UNESCAPED_UNICODE);
`;
}

function generateOpenCartProductsPhp(config) {
  const openCartUrl = escapePhpSingleQuoted(
    (config.openCartApiUrl || "https://shop.twolionsinternational.com").replace(/\/+$/, "")
  );
  const openCartSecret = escapePhpSingleQuoted(
    config.openCartApiSecret || "TwoLions_LiveSecret_2026_KeySecure"
  );

  return `<?php
/**
 * Two Lions International - Live OpenCart Store Bridge (Static Export)
 * Generato automaticamente da npm run build:static
 */

declare(strict_types=1);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$OPENCART_API_URL = '${openCartUrl}';
$OPENCART_API_SECRET = '${openCartSecret}';

$rawInput = file_get_contents('php://input');
$payload = json_decode($rawInput ?: '', true);
if (!is_array($payload)) {
    $payload = [];
}

$category = isset($payload['category']) ? trim((string)$payload['category']) : (isset($_GET['category']) ? trim((string)$_GET['category']) : '');
$slug = isset($payload['slug']) ? trim((string)$payload['slug']) : (isset($_GET['slug']) ? trim((string)$_GET['slug']) : '');
$lang = strtolower(trim((string)($payload['lang'] ?? ($_GET['lang'] ?? 'it')))) === 'en' ? 'en' : 'it';

function oc_http_get(string $url, array $headers = [], int $timeout = 6): ?array {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT        => $timeout,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_HTTPHEADER     => $headers,
            CURLOPT_SSL_VERIFYPEER => true,
        ]);
        $body = curl_exec($ch);
        $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($body === false) {
            return null;
        }
        return ['status' => $status, 'body' => (string)$body];
    }

    $headerStr = implode("\\r\\n", $headers);
    $ctx = stream_context_create([
        'http' => [
            'method'  => 'GET',
            'header'  => $headerStr,
            'timeout' => $timeout,
            'ignore_errors' => true,
        ],
    ]);
    $body = @file_get_contents($url, false, $ctx);
    if ($body === false) {
        return null;
    }
    $status = 200;
    if (isset($http_response_header[0]) && preg_match('/\\s(\\d{3})\\s/', $http_response_header[0], $m)) {
        $status = (int)$m[1];
    }
    return ['status' => $status, 'body' => (string)$body];
}

function oc_http_get_many(array $urls, int $timeout = 6): array {
    $results = [];
    if (function_exists('curl_multi_init') && count($urls) > 1) {
        $mh = curl_multi_init();
        $handles = [];
        foreach ($urls as $key => $url) {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_TIMEOUT        => $timeout,
                CURLOPT_CONNECTTIMEOUT => 4,
                CURLOPT_HTTPHEADER     => ['Accept: text/html'],
                CURLOPT_SSL_VERIFYPEER => true,
            ]);
            curl_multi_add_handle($mh, $ch);
            $handles[$key] = $ch;
        }
        $running = null;
        do {
            curl_multi_exec($mh, $running);
            if ($running > 0) {
                curl_multi_select($mh, 0.2);
            }
        } while ($running > 0);
        foreach ($handles as $key => $ch) {
            $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $body = curl_multi_getcontent($ch);
            if ($status >= 200 && $status < 300 && is_string($body)) {
                $results[$key] = $body;
            }
            curl_multi_remove_handle($mh, $ch);
            curl_close($ch);
        }
        curl_multi_close($mh);
        return $results;
    }

    foreach ($urls as $key => $url) {
        $resp = oc_http_get($url, ['Accept: text/html'], $timeout);
        if ($resp && $resp['status'] >= 200 && $resp['status'] < 300) {
            $results[$key] = $resp['body'];
        }
    }
    return $results;
}

function oc_is_real_image(string $url): bool {
    return $url !== '' && !preg_match('/no_image|placeholder/i', $url);
}

function oc_strip_image_cache_path(string $url): string {
    if (!preg_match('#/image/cache/#i', $url)) {
        return $url;
    }
    $parts = parse_url($url);
    if (!is_array($parts) || empty($parts['path'])) {
        $replaced = preg_replace('#/image/cache/#i', '/image/', $url, 1);
        return (string)preg_replace('/-\\d+x\\d+(?=\\.[a-z0-9]+$)/i', '', (string)$replaced);
    }
    $path = (string)preg_replace('#/image/cache/#i', '/image/', $parts['path'], 1);
    $path = (string)preg_replace('/-\\d+x\\d+(?=\\.[a-z0-9]+$)/i', '', $path);
    $rebuilt = '';
    if (!empty($parts['scheme'])) {
        $rebuilt .= $parts['scheme'] . '://';
        if (!empty($parts['host'])) {
            $rebuilt .= $parts['host'];
            if (!empty($parts['port'])) $rebuilt .= ':' . $parts['port'];
        }
    }
    $rebuilt .= $path;
    if (!empty($parts['query'])) $rebuilt .= '?' . $parts['query'];
    return $rebuilt;
}

function oc_normalize_image_url(string $rawUrl, string $baseUrl): string {
    $cleaned = trim(html_entity_decode($rawUrl, ENT_QUOTES, 'UTF-8'));
    if ($cleaned === '') return '';
    if (preg_match('#^/(Food&Beverage|Parfum_Bottles|Breda2026_Merch)/#', $cleaned)) return $cleaned;
    if (preg_match('#^https?://#i', $cleaned)) return oc_strip_image_cache_path($cleaned);
    if (str_starts_with($cleaned, '//')) return oc_strip_image_cache_path('https:' . $cleaned);
    return oc_strip_image_cache_path(rtrim($baseUrl, '/') . '/' . ltrim($cleaned, '/'));
}

function oc_parse_price(string $raw): array {
    $numeric = str_replace(',', '.', preg_replace('/[^0-9.,]/', '', $raw) ?? '');
    $value = is_numeric($numeric) ? (float)$numeric : 0.0;
    if ($value <= 0) {
        return ['price' => '00,00€', 'amountCents' => 0];
    }
    $cents = (int)round($value * 100);
    $formatted = number_format($value, 2, ',', '') . '€';
    return ['price' => $formatted, 'amountCents' => $cents];
}

function oc_normalize_display_name(string $name, string $slug): string {
    $n = strtolower($name);
    $s = strtolower($slug);
    if (str_contains($n, 'weisse') || str_contains($n, 'wheat') || str_contains($s, 'weisse')) return 'Two Lions Beer - WEISSE';
    if (str_contains($n, 'lager') || str_contains($n, 'lagher') || str_contains($s, 'lager')) return 'Two Lions Beer - LAGER CHIARA';
    if (str_contains($n, 'ipa') || str_contains($n, 'pale ale') || str_contains($s, 'lpa')) return 'Two Lions Beer - IPA';
    if (str_contains($n, 'blanche') || str_contains($n, 'white') || str_contains($s, 'blanche')) return 'Two Lions Beer - BLANCHE';
    if (str_contains($n, 'femme') || str_contains($s, 'femme')) return 'Cagliari pour femme - ROSSO';
    if (str_contains($n, 'homme') || str_contains($s, 'homme')) return 'Cagliari pour homme - BLU';
    if (str_contains($n, 'unisex') || str_contains($s, 'unisex')) return 'Cagliari unisex - ROSSOBLU';
    if (str_contains($n, 'two lions') || str_contains($s, 'two-lions')) return 'Two Lions - FOR MAN';
    return $name;
}

function oc_sort_beers(array $products): array {
    usort($products, function ($a, $b) {
        $order = function ($item) {
            $n = strtolower($item['name'] ?? '');
            $s = strtolower($item['slug'] ?? '');
            if (str_contains($n, 'lager') || str_contains($n, 'lagher') || str_contains($s, 'lager')) return 1;
            if (str_contains($n, 'blanche') || str_contains($n, 'white') || str_contains($s, 'blanche')) return 2;
            if (str_contains($n, 'weisse') || str_contains($n, 'wheat') || str_contains($s, 'weisse')) return 3;
            if (str_contains($n, 'ipa') || str_contains($n, 'pale ale') || str_contains($s, 'lpa')) return 4;
            return 99;
        };
        return $order($a) <=> $order($b);
    });
    return $products;
}

function oc_sort_perfumes(array $products): array {
    usort($products, function ($a, $b) {
        $order = function ($item) {
            $n = strtolower($item['name'] ?? '');
            $s = strtolower($item['slug'] ?? '');
            if (str_contains($n, 'femme') || str_contains($s, 'femme')) return 1;
            if (str_contains($n, 'homme') || str_contains($s, 'homme')) return 2;
            if (str_contains($n, 'unisex') || str_contains($s, 'unisex')) return 3;
            if (str_contains($n, 'two lions') || str_contains($s, 'two-lions') || str_contains($n, 'man')) return 4;
            return 99;
        };
        return $order($a) <=> $order($b);
    });
    return $products;
}

function oc_format_euro_cents(int $cents): string {
    if ($cents <= 0) return '00,00€';
    return number_format($cents / 100, 2, ',', '') . '€';
}

function oc_detect_beer_size(string $text): ?array {
    $has33 = (bool)preg_match('/\\b33\\s*cl\\b/i', $text);
    $has50 = (bool)preg_match('/\\b50\\s*cl\\b/i', $text);
    if ($has33 && $has50) {
        return null;
    }
    if ($has33) {
        return ['label' => '33 cl', 'slugPart' => '33cl', 'sizeOrder' => 33.0];
    }
    if ($has50) {
        return ['label' => '50 cl', 'slugPart' => '50cl', 'sizeOrder' => 50.0];
    }
    if (preg_match('/\\b(\\d+(?:[.,]\\d+)?)\\s*(cl|ml|l)\\b/i', $text, $m)) {
        $unit = strtolower($m[2]);
        $numStr = str_replace(',', '.', $m[1]);
        return [
            'label'     => $m[1] . ' ' . $unit,
            'slugPart'  => strtolower($numStr . $unit),
            'sizeOrder' => (float)$numStr,
        ];
    }
    return null;
}

function oc_parse_option_label_parts(string $rawLabel, ?array $forcedSize): array {
    $cleaned = trim((string)preg_replace('/\\s+/', ' ', $rawLabel));
    $detectedSize = oc_detect_beer_size($cleaned);
    $sizeInfo = $detectedSize ?? $forcedSize;

    $remainder = $cleaned;
    if ($detectedSize !== null) {
        $remainder = (string)preg_replace('/\\b\\d+(?:[.,]\\d+)?\\s*(?:cl|ml|l)\\b/i', '', $cleaned, 1);
        $remainder = trim((string)preg_replace('/^[\\s\\-–·|\\/()]+|[\\s\\-–·|\\/()]+$/u', '', $remainder));
    }

    $sizeOrder = $sizeInfo['sizeOrder'] ?? 999.0;
    $packOrder = preg_match('/(\\d+)/', $remainder, $pm) ? (int)$pm[1] : 1;
    $sortOrder = (int)round($sizeOrder * 1000) + $packOrder;

    if ($remainder !== '' && $sizeInfo !== null) {
        $packSlug = strtolower((string)preg_replace('/[^A-Za-z0-9]+/', '', $remainder));
        return [
            'label'     => $sizeInfo['label'] . ' · ' . $remainder,
            'slugPart'  => $sizeInfo['slugPart'] . '-' . $packSlug,
            'sizeLabel' => $sizeInfo['label'],
            'packLabel' => $remainder,
            'sortOrder' => $sortOrder,
        ];
    }

    if ($sizeInfo !== null) {
        return [
            'label'     => $sizeInfo['label'],
            'slugPart'  => $sizeInfo['slugPart'],
            'sizeLabel' => $sizeInfo['label'],
            'packLabel' => null,
            'sortOrder' => $sortOrder,
        ];
    }

    $slugPart = strtolower((string)preg_replace('/[^A-Za-z0-9]+/', '', $cleaned));
    return [
        'label'     => $cleaned,
        'slugPart'  => $slugPart,
        'sizeLabel' => null,
        'packLabel' => $remainder !== '' ? $remainder : $cleaned,
        'sortOrder' => $sortOrder,
    ];
}

function oc_parse_product_code(string $html): ?string {
    if (!preg_match('/<li>\\s*(?:Product\\s*Code|Codice\\s*Prodotto|Modello|Model)\\s*:([^<]+)<\\/li>/i', $html, $m)) {
        return null;
    }
    $code = trim((string)preg_replace('/\\s+/', ' ', html_entity_decode($m[1], ENT_QUOTES, 'UTF-8')));
    return $code !== '' ? $code : null;
}

function oc_parse_product_ean(string $html): ?string {
    if (!preg_match('/<li>\\s*(?:EAN(?:-?13)?|Codice\\s*EAN)\\s*:([^<]+)<\\/li>/i', $html, $m)) {
        return null;
    }
    $ean = trim((string)preg_replace('/\\s+/', ' ', html_entity_decode($m[1], ENT_QUOTES, 'UTF-8')));
    return $ean !== '' ? $ean : null;
}

function oc_parse_availability(string $html): bool {
    if (!preg_match('/<li>\\s*(?:Availability|Disponibilit(?:à|&agrave;|a))\\s*:([^<]+)<\\/li>/i', $html, $availM)) {
        return false;
    }
    $text = trim((string)preg_replace('/\\s+/', ' ', html_entity_decode($availM[1], ENT_QUOTES, 'UTF-8')));
    if ($text === '') return false;
    if (preg_match('/out\\s*of\\s*stock|esaurit|non\\s*disponibil|pre-?order|2-3\\s*days|unavailable/i', $text)) {
        return false;
    }
    if (preg_match('/in\\s*stock|disponibil/i', $text)) {
        return true;
    }
    if (preg_match('/^\\d+$/', $text)) {
        return ((int)$text) > 0;
    }
    return false;
}

function oc_extract_detail_data(string $html, string $baseUrl, string $baseId, string $baseSlug, int $baseAmountCents, ?array $forcedSize = null): array {
    $inStock = oc_parse_availability($html);
    $productCode = oc_parse_product_code($html);
    $productEan = oc_parse_product_ean($html);
    $imageSrc = null;
    if (preg_match('/<div class="image[^"]*">([\\s\\S]*?)<\\/div>/i', $html, $block)) {
        $popup = $block[1];
        $candidate = '';
        if (preg_match('/<a [^>]*href="([^"]+)"/i', $popup, $hrefM)) {
            $candidate = $hrefM[1];
        } elseif (preg_match('/<img [^>]*src="([^"]+)"/i', $popup, $imgM)) {
            $candidate = $imgM[1];
        }
        $normalized = oc_normalize_image_url($candidate, $baseUrl);
        if (oc_is_real_image($normalized)) {
            $imageSrc = $normalized;
        }
    }

    $effectiveSize = $forcedSize ?? ($productCode !== null ? oc_detect_beer_size($productCode) : null);
    $formats = [];
    if (preg_match('/<form id="form-product">([\\s\\S]*?)<\\/form>/i', $html, $formM)) {
        if (preg_match_all('/<label [^>]*for="input-option-value-\\d+"[^>]*>([\\s\\S]*?)<\\/label>/i', $formM[1], $labelMatches)) {
            $parsed = [];
            foreach ($labelMatches[1] as $rawHtmlLabel) {
                $text = trim((string)preg_replace('/\\s+/', ' ', strip_tags(html_entity_decode($rawHtmlLabel, ENT_QUOTES, 'UTF-8'))));
                if ($text === '') continue;

                $hasPrice = preg_match('/^(.+?)\\s*\\(\\s*([+-])\\s*[^0-9.,]*([0-9]+(?:[.,][0-9]+)?)\\s*[^)]*\\)\\s*$/', $text, $optM);
                $rawLabel = $hasPrice ? trim($optM[1]) : $text;
                $parts = oc_parse_option_label_parts($rawLabel, $effectiveSize);
                if ($parts['slugPart'] === '') continue;

                $finalCents = $baseAmountCents;
                if ($hasPrice) {
                    $sign = $optM[2];
                    $deltaNum = str_replace(',', '.', $optM[3]);
                    if (is_numeric($deltaNum)) {
                        $deltaCents = (int)round((float)$deltaNum * 100);
                        $finalCents = $sign === '-'
                            ? max(0, $baseAmountCents - $deltaCents)
                            : ($baseAmountCents + $deltaCents);
                    }
                }

                $isFormatInStock = $inStock && $finalCents > 0;
                $idPrefix = $productCode ?? $baseId;
                $suffix = strtoupper($parts['slugPart']);
                $formatId = str_ends_with(strtoupper($idPrefix), '-' . $suffix)
                    ? $idPrefix
                    : ($idPrefix . '-' . $suffix);
                $item = [
                    'id'           => $formatId,
                    'slug'         => $baseSlug . '-' . $parts['slugPart'],
                    'label'        => $parts['label'],
                    'price'        => oc_format_euro_cents($finalCents),
                    'amountCents'  => $finalCents,
                    'isDiscounted' => false,
                    'inStock'      => $isFormatInStock,
                    'quantity'     => $isFormatInStock ? 50 : 0,
                    '_order'       => $parts['sortOrder'],
                ];
                if ($productCode !== null) $item['code'] = $productCode;
                if ($productEan !== null) $item['ean'] = $productEan;
                if ($parts['sizeLabel'] !== null) $item['sizeLabel'] = $parts['sizeLabel'];
                if ($parts['packLabel'] !== null) $item['packLabel'] = $parts['packLabel'];
                $parsed[] = $item;
            }

            usort($parsed, fn($a, $b) => $a['_order'] <=> $b['_order']);
            foreach ($parsed as $item) {
                unset($item['_order']);
                $formats[] = $item;
            }
        }
    }

    return [
        'imageSrc'    => $imageSrc,
        'formats'     => $formats,
        'inStock'     => $inStock,
        'productCode' => $productCode,
        'productEan'  => $productEan,
    ];
}

function oc_fetch_json_api(string $baseUrl, string $secret, string $cat, string $lang): ?array {
    $endpoints = ['/index.php?route=extension/twolions/products', '/api_products.php'];
    foreach ($endpoints as $ep) {
        $sep = str_contains($ep, '?') ? '&' : '?';
        $params = ['lang' => $lang];
        if ($cat !== '' && $cat !== 'all') $params['category'] = $cat;
        $url = $baseUrl . $ep . $sep . http_build_query($params);
        $resp = oc_http_get($url, [
            'Authorization: Bearer ' . $secret,
            'Accept: application/json',
        ], 4);
        if ($resp && $resp['status'] >= 200 && $resp['status'] < 300) {
            $data = json_decode($resp['body'], true);
            if (is_array($data) && !empty($data['success']) && !empty($data['products']) && is_array($data['products'])) {
                $mapped = [];
                foreach ($data['products'] as $p) {
                    $displayName = oc_normalize_display_name((string)($p['name'] ?? ''), (string)($p['slug'] ?? ''));
                    $productEan = trim((string)($p['ean'] ?? ''));
                    $productCode = trim((string)($p['code'] ?? ''));
                    $formats = $p['formats'] ?? null;
                    if (is_array($formats)) {
                        foreach ($formats as &$fmt) {
                            if (!empty($fmt['imageSrc'])) {
                                $fmt['imageSrc'] = oc_normalize_image_url((string)$fmt['imageSrc'], $baseUrl);
                            }
                            if ($productEan !== '' && empty($fmt['ean'])) {
                                $fmt['ean'] = $productEan;
                            }
                            if ($productCode !== '' && empty($fmt['code'])) {
                                $fmt['code'] = $productCode;
                            }
                        }
                        unset($fmt);
                    }
                    $mappedItem = [
                        'id'               => $p['id'],
                        'slug'             => $p['slug'],
                        'category'         => $p['category'],
                        'name'             => $displayName,
                        'amountCents'      => (int)($p['amountCents'] ?? 0),
                        'price'            => (string)($p['price'] ?? '00,00€'),
                        'isDiscounted'     => !empty($p['isDiscounted']),
                        'shortDescription' => (string)($p['shortDescription'] ?? ''),
                        'fullDescription'  => is_array($p['fullDescription'] ?? null) ? $p['fullDescription'] : [(string)($p['shortDescription'] ?? '')],
                        'imageSrc'         => oc_normalize_image_url((string)($p['imageSrc'] ?? ''), $baseUrl),
                        'imageAlt'         => $displayName,
                        'formats'          => $formats,
                        'inStock'          => isset($p['inStock']) ? (bool)$p['inStock'] : ((int)($p['quantity'] ?? 0) > 0),
                        'quantity'         => (int)($p['quantity'] ?? 0),
                    ];
                    if ($productCode !== '') $mappedItem['code'] = $productCode;
                    if ($productEan !== '') $mappedItem['ean'] = $productEan;
                    $mapped[] = $mappedItem;
                }
                return $mapped;
            }
        }
    }
    return null;
}

function oc_fetch_live_beers(string $baseUrl, string $lang): array {
    $languageParam = $lang === 'en' ? 'en-gb' : 'it-it';
    $urls = [
        $baseUrl . '/index.php?route=product/category&path=59_62&language=' . $languageParam . '&limit=100',
        $baseUrl . '/index.php?route=product/category&path=59&language=' . $languageParam . '&limit=100',
        $baseUrl . '/index.php?route=product/search&search=WEISSE&language=' . $languageParam . '&limit=100',
        $baseUrl . '/index.php?route=product/search&search=BEER&language=' . $languageParam . '&limit=100',
    ];
    $pages = oc_http_get_many($urls, 5);
    $seen = [];
    $items = [];
    $forcedSizes = [];
    $categoryLabel = $lang === 'en' ? 'Beer' : 'Birra';

    foreach ($pages as $html) {
        if (!preg_match_all('/<div class="product-thumb">([\\s\\S]*?)<\\/form>\\s*<\\/div>\\s*<\\/div>/', $html, $matches)) {
            continue;
        }
        foreach ($matches[1] as $chunk) {
            if (!preg_match('/product_id=(\\d+)/', $chunk, $idM) || !preg_match('/<h4><a [^>]*>([^<]+)<\\/a><\\/h4>/', $chunk, $nameM)) {
                continue;
            }
            $ocId = $idM[1];
            if (isset($seen[$ocId])) continue;
            $seen[$ocId] = true;

            $rawName = trim(html_entity_decode($nameM[1], ENT_QUOTES, 'UTF-8'));
            $nLower = strtolower($rawName);
            $rawDesc = preg_match('/<p>([\\s\\S]*?)<\\/p>/', $chunk, $descM)
                ? trim(strip_tags(html_entity_decode($descM[1], ENT_QUOTES, 'UTF-8')))
                : '';
            $priceInfo = oc_parse_price(
                preg_match('/class="price-new">([^<]+)<\\/span>/', $chunk, $priceM) ? trim($priceM[1]) : '00,00€'
            );

            $slug = 'food-product-' . $ocId;
            $baseId = 'FB-' . $ocId;
            $displayName = $rawName;
            if (str_contains($nLower, 'weisse') || str_contains($nLower, 'wheat')) {
                $slug = 'twolions-birra-weisse';
                $baseId = 'FB-BEER-WEISSE';
                $displayName = 'Two Lions Beer - WEISSE';
            } elseif (str_contains($nLower, 'lager') || str_contains($nLower, 'lagher')) {
                $slug = 'twolions-birra-lager';
                $baseId = 'FB-BEER-LAGER';
                $displayName = 'Two Lions Beer - LAGER CHIARA';
            } elseif (str_contains($nLower, 'ipa') || str_contains($nLower, 'pale ale')) {
                $slug = 'twolions-birra-lpa';
                $baseId = 'FB-BEER-IPA';
                $displayName = 'Two Lions Beer - IPA';
            } elseif (str_contains($nLower, 'blanche') || str_contains($nLower, 'white')) {
                $slug = 'twolions-birra-blanche';
                $baseId = 'FB-BEER-BLANCHE';
                $displayName = 'Two Lions Beer - BLANCHE';
            }

            $rawImg = preg_match('/<img [^>]*src="([^"]+)"/', $chunk, $imgM)
                ? oc_normalize_image_url($imgM[1], $baseUrl)
                : '';
            $imageSrc = oc_is_real_image($rawImg) ? $rawImg : '/Food&Beverage/birra_sfondo_mare.png';

            $forcedSizes[$ocId] = oc_detect_beer_size($rawName);
            $items[$ocId] = [
                'id'               => $baseId,
                'slug'             => $slug,
                'category'         => $categoryLabel,
                'name'             => $displayName,
                'amountCents'      => $priceInfo['amountCents'],
                'price'            => $priceInfo['price'],
                'isDiscounted'     => false,
                'shortDescription' => mb_substr($rawDesc, 0, 160) . (mb_strlen($rawDesc) > 160 ? '...' : ''),
                'fullDescription'  => [$rawDesc],
                'imageSrc'         => $imageSrc,
                'imageAlt'         => $displayName,
                'formats'          => [
                    [
                        'id'           => $baseId . '-33CL',
                        'slug'         => $slug . '-33cl',
                        'label'        => '33 cl',
                        'price'        => $priceInfo['price'],
                        'amountCents'  => $priceInfo['amountCents'],
                        'isDiscounted' => false,
                        'inStock'      => false,
                        'quantity'     => 0,
                    ],
                    [
                        'id'           => $baseId . '-50CL',
                        'slug'         => $slug . '-50cl',
                        'label'        => '50 cl',
                        'price'        => $priceInfo['price'],
                        'amountCents'  => $priceInfo['amountCents'],
                        'isDiscounted' => false,
                        'inStock'      => false,
                        'quantity'     => 0,
                    ],
                ],
                'inStock'          => false,
                'quantity'         => 0,
            ];
        }
    }

    if (!empty($items)) {
        $detailUrls = [];
        foreach (array_keys($items) as $ocId) {
            $detailUrls[$ocId] = $baseUrl . '/index.php?route=product/product&product_id=' . $ocId . '&language=' . $languageParam;
        }
        $detailPages = oc_http_get_many($detailUrls, 5);
        foreach ($detailPages as $ocId => $detailHtml) {
            $forcedSize = $forcedSizes[$ocId] ?? null;
            $detail = oc_extract_detail_data(
                $detailHtml,
                $baseUrl,
                (string)$items[$ocId]['id'],
                (string)$items[$ocId]['slug'],
                (int)$items[$ocId]['amountCents'],
                $forcedSize
            );
            if ($detail['imageSrc'] !== null) {
                $items[$ocId]['imageSrc'] = $detail['imageSrc'];
            }
            $productCode = $detail['productCode'] ?? null;
            if ($productCode !== null) {
                $items[$ocId]['code'] = $productCode;
            }
            $productEan = $detail['productEan'] ?? null;
            if ($productEan !== null) {
                $items[$ocId]['ean'] = $productEan;
            }
            $effectiveSize = $forcedSize ?? ($productCode !== null ? oc_detect_beer_size($productCode) : null);
            $detailInStock = !empty($detail['inStock']);

            if (!empty($detail['formats'])) {
                $items[$ocId]['formats'] = $detail['formats'];
            } elseif ($effectiveSize !== null) {
                $fmtOk = $detailInStock && ((int)$items[$ocId]['amountCents'] > 0);
                $fmtItem = [
                    'id'           => $productCode ?? ($items[$ocId]['id'] . '-' . strtoupper($effectiveSize['slugPart'])),
                    'slug'         => $items[$ocId]['slug'] . '-' . $effectiveSize['slugPart'],
                    'label'        => $effectiveSize['label'],
                    'sizeLabel'    => $effectiveSize['label'],
                    'price'        => $items[$ocId]['price'],
                    'amountCents'  => $items[$ocId]['amountCents'],
                    'isDiscounted' => false,
                    'inStock'      => $fmtOk,
                    'quantity'     => $fmtOk ? 50 : 0,
                ];
                if ($productCode !== null) {
                    $fmtItem['code'] = $productCode;
                }
                if ($productEan !== null) {
                    $fmtItem['ean'] = $productEan;
                }
                $items[$ocId]['formats'] = [$fmtItem];
            } else {
                foreach ($items[$ocId]['formats'] as &$fmt) {
                    $fmtOk = $detailInStock && ((int)$fmt['amountCents'] > 0);
                    $fmt['inStock'] = $fmtOk;
                    $fmt['quantity'] = $fmtOk ? 50 : 0;
                    if ($productCode !== null) {
                        $fmt['code'] = $productCode;
                    }
                    if ($productEan !== null) {
                        $fmt['ean'] = $productEan;
                    }
                }
                unset($fmt);
            }

            $resolvedImg = (string)($items[$ocId]['imageSrc'] ?? '');
            foreach ($items[$ocId]['formats'] as &$fmt) {
                if (empty($fmt['imageSrc']) && $resolvedImg !== '') {
                    $fmt['imageSrc'] = $resolvedImg;
                }
                if ($productEan !== null && empty($fmt['ean'])) {
                    $fmt['ean'] = $productEan;
                }
            }
            unset($fmt);

            $hasFormatInStock = false;
            foreach ($items[$ocId]['formats'] as $fmt) {
                if (!empty($fmt['inStock']) && ((int)$fmt['amountCents'] > 0)) {
                    $hasFormatInStock = true;
                    break;
                }
            }
            $productInStock = $detailInStock && ($hasFormatInStock || ((int)$items[$ocId]['amountCents'] > 0));
            $items[$ocId]['inStock'] = $productInStock;
            $items[$ocId]['quantity'] = $productInStock ? 100 : 0;
        }
    }

    $grouped = [];
    foreach ($items as $item) {
        $slugKey = $item['slug'];
        if (!isset($grouped[$slugKey])) {
            $grouped[$slugKey] = $item;
            continue;
        }

        $mergedFormats = $grouped[$slugKey]['formats'] ?? [];
        foreach (($item['formats'] ?? []) as $fmt) {
            $foundIdx = -1;
            foreach ($mergedFormats as $idx => $existingFmt) {
                if (($existingFmt['slug'] ?? '') === ($fmt['slug'] ?? '')) {
                    $foundIdx = $idx;
                    break;
                }
            }
            if ($foundIdx === -1) {
                $mergedFormats[] = $fmt;
            } elseif (((int)($fmt['amountCents'] ?? 0) > 0) || !empty($fmt['inStock'])) {
                $mergedFormats[$foundIdx] = $fmt;
            }
        }

        usort($mergedFormats, function ($a, $b) {
            $sa = oc_detect_beer_size((string)($a['sizeLabel'] ?? $a['label'] ?? ''))['sizeOrder'] ?? 999.0;
            $sb = oc_detect_beer_size((string)($b['sizeLabel'] ?? $b['label'] ?? ''))['sizeOrder'] ?? 999.0;
            if ($sa !== $sb) return $sa <=> $sb;
            $pa = preg_match('/(\\d+)/', (string)($a['packLabel'] ?? ''), $ma) ? (int)$ma[1] : 1;
            $pb = preg_match('/(\\d+)/', (string)($b['packLabel'] ?? ''), $mb) ? (int)$mb[1] : 1;
            return $pa <=> $pb;
        });

        $existingImg = (string)($grouped[$slugKey]['imageSrc'] ?? '');
        if ($existingImg === '' || str_contains($existingImg, 'birra_sfondo_mare.png')) {
            $grouped[$slugKey]['imageSrc'] = $item['imageSrc'];
        }
        $anyInStock = false;
        foreach ($mergedFormats as $fmt) {
            if (!empty($fmt['inStock']) && ((int)($fmt['amountCents'] ?? 0) > 0)) {
                $anyInStock = true;
                break;
            }
        }
        if (count($mergedFormats) > 1) {
            $grouped[$slugKey]['amountCents'] = 0;
            $grouped[$slugKey]['price'] = '00,00€';
        }
        $grouped[$slugKey]['formats'] = $mergedFormats;
        $grouped[$slugKey]['inStock'] = $anyInStock;
        $grouped[$slugKey]['quantity'] = $anyInStock ? 100 : 0;
    }

    return oc_sort_beers(array_values($grouped));
}

function oc_fetch_live_parfums(string $baseUrl, string $lang): array {
    $languageParam = $lang === 'en' ? 'en-gb' : 'it-it';
    $urls = [
        $baseUrl . '/index.php?route=product/category&path=60&language=' . $languageParam,
        $baseUrl . '/index.php?route=product/search&search=LIONS&language=' . $languageParam,
    ];
    $pages = oc_http_get_many($urls, 5);
    $seen = [];
    $items = [];

    foreach ($pages as $html) {
        if (!preg_match_all('/<div class="product-thumb">([\\s\\S]*?)<\\/form>\\s*<\\/div>\\s*<\\/div>/', $html, $matches)) {
            continue;
        }
        foreach ($matches[1] as $chunk) {
            if (!preg_match('/product_id=(\\d+)/', $chunk, $idM) || !preg_match('/<h4><a [^>]*>([^<]+)<\\/a><\\/h4>/', $chunk, $nameM)) {
                continue;
            }
            $ocId = $idM[1];
            if (isset($seen[$ocId])) continue;
            $seen[$ocId] = true;

            $rawName = trim(html_entity_decode($nameM[1], ENT_QUOTES, 'UTF-8'));
            $nLower = strtolower($rawName);
            if (
                str_contains($nLower, 'beer') ||
                str_contains($nLower, 'birra') ||
                str_contains($nLower, 'weisse') ||
                str_contains($nLower, 'lager') ||
                str_contains($nLower, 'lagher') ||
                str_contains($nLower, 'blanche')
            ) {
                continue;
            }

            $rawDesc = preg_match('/<p>([\\s\\S]*?)<\\/p>/', $chunk, $descM)
                ? trim(strip_tags(html_entity_decode($descM[1], ENT_QUOTES, 'UTF-8')))
                : '';
            $priceInfo = oc_parse_price(
                preg_match('/class="price-new">([^<]+)<\\/span>/', $chunk, $priceM) ? trim($priceM[1]) : '00,00€'
            );

            $slug = 'parfum-product';
            $fallbackImageSrc = '';
            $baseId = 'PF-' . $ocId;
            $displayName = $rawName;

            if (str_contains($nLower, 'femme')) {
                $slug = 'cagliari-pour-femme-rosso';
                $baseId = 'PF-CAG-FEMME';
                $displayName = 'Cagliari pour femme - ROSSO';
                $fallbackImageSrc = '/Parfum_Bottles/Cagliari_pourFemme.jpeg';
            } elseif (str_contains($nLower, 'homme')) {
                $slug = 'cagliari-pour-homme-blu';
                $baseId = 'PF-CAG-HOMME';
                $displayName = 'Cagliari pour homme - BLU';
                $fallbackImageSrc = '/Parfum_Bottles/Cagliari_pourHomme.jpeg';
            } elseif (str_contains($nLower, 'unisex')) {
                $slug = 'cagliari-unisex-rossoblu';
                $baseId = 'PF-CAG-UNISEX';
                $displayName = 'Cagliari unisex - ROSSOBLU';
                $fallbackImageSrc = '/Parfum_Bottles/Cagliari_unisex.jpeg';
            } elseif (str_contains($nLower, 'two lions') || str_contains($nLower, 'man')) {
                $slug = 'two-lions-for-man';
                $baseId = 'PF-TL-MAN';
                $displayName = 'Two Lions - FOR MAN';
                $fallbackImageSrc = '/Parfum_Bottles/TwoLions_forMan.jpg';
            }

            $rawImg = preg_match('/<img [^>]*src="([^"]+)"/', $chunk, $imgM)
                ? oc_normalize_image_url($imgM[1], $baseUrl)
                : '';
            $imageSrc = oc_is_real_image($rawImg) ? $rawImg : $fallbackImageSrc;

            $items[$ocId] = [
                'id'               => $baseId,
                'slug'             => $slug,
                'category'         => 'Parfum',
                'name'             => $displayName,
                'amountCents'      => $priceInfo['amountCents'],
                'price'            => $priceInfo['price'],
                'isDiscounted'     => false,
                'shortDescription' => mb_substr($rawDesc, 0, 160) . (mb_strlen($rawDesc) > 160 ? '...' : ''),
                'fullDescription'  => [$rawDesc],
                'imageSrc'         => $imageSrc,
                'imageAlt'         => $displayName,
                'formats'          => [
                    [
                        'id'           => $baseId . '-50ML',
                        'slug'         => $slug . '-50ml',
                        'label'        => '50 ml',
                        'price'        => '00,00€',
                        'amountCents'  => 0,
                        'isDiscounted' => false,
                        'inStock'      => false,
                        'quantity'     => 0,
                    ],
                    [
                        'id'           => $baseId . '-10ML',
                        'slug'         => $slug . '-10ml',
                        'label'        => '10 ml',
                        'price'        => '00,00€',
                        'amountCents'  => 0,
                        'isDiscounted' => false,
                        'inStock'      => false,
                        'quantity'     => 0,
                    ],
                ],
                'inStock'          => false,
                'quantity'         => 0,
            ];
        }
    }

    if (!empty($items)) {
        $detailUrls = [];
        foreach (array_keys($items) as $ocId) {
            $detailUrls[$ocId] = $baseUrl . '/index.php?route=product/product&product_id=' . $ocId . '&language=' . $languageParam;
        }
        $detailPages = oc_http_get_many($detailUrls, 5);
        foreach ($detailPages as $ocId => $detailHtml) {
            $detail = oc_extract_detail_data(
                $detailHtml,
                $baseUrl,
                (string)$items[$ocId]['id'],
                (string)$items[$ocId]['slug'],
                (int)$items[$ocId]['amountCents']
            );
            if (!empty($detail['imageSrc'])) {
                $items[$ocId]['imageSrc'] = $detail['imageSrc'];
            }
            if (!empty($detail['productCode'])) {
                $items[$ocId]['code'] = $detail['productCode'];
            }
            if (!empty($detail['productEan'])) {
                $items[$ocId]['ean'] = $detail['productEan'];
            }
            $resolvedImg = (string)($items[$ocId]['imageSrc'] ?? '');
            $detailInStock = !empty($detail['inStock']);
            $items[$ocId]['inStock'] = $detailInStock;
            $items[$ocId]['quantity'] = $detailInStock ? 100 : 0;
            foreach ($items[$ocId]['formats'] as &$fmt) {
                if (empty($fmt['imageSrc']) && $resolvedImg !== '') {
                    $fmt['imageSrc'] = $resolvedImg;
                }
                if (!empty($detail['productCode']) && empty($fmt['code'])) {
                    $fmt['code'] = $detail['productCode'];
                }
                if (!empty($detail['productEan']) && empty($fmt['ean'])) {
                    $fmt['ean'] = $detail['productEan'];
                }
                $fmt['inStock'] = $detailInStock;
                $fmt['quantity'] = $detailInStock ? 50 : 0;
            }
            unset($fmt);
        }
    }

    return oc_sort_perfumes(array_values($items));
}

$normCat = strtolower($category);
$products = [];

if ($normCat === '' || $normCat === 'all') {
    $beers = oc_fetch_json_api($OPENCART_API_URL, $OPENCART_API_SECRET, 'food-and-beverage', $lang);
    if ($beers === null) {
        $beers = oc_fetch_live_beers($OPENCART_API_URL, $lang);
    } else {
        $beers = oc_sort_beers($beers);
    }

    $parfums = oc_fetch_json_api($OPENCART_API_URL, $OPENCART_API_SECRET, 'parfum', $lang);
    if ($parfums === null) {
        $parfums = oc_fetch_live_parfums($OPENCART_API_URL, $lang);
    } else {
        $parfums = oc_sort_perfumes($parfums);
    }

    $products = array_merge($beers, $parfums);
} elseif ($normCat === 'food-and-beverage') {
    $beers = oc_fetch_json_api($OPENCART_API_URL, $OPENCART_API_SECRET, 'food-and-beverage', $lang);
    $products = $beers !== null ? oc_sort_beers($beers) : oc_fetch_live_beers($OPENCART_API_URL, $lang);
} else {
    $parfums = oc_fetch_json_api($OPENCART_API_URL, $OPENCART_API_SECRET, $normCat, $lang);
    $products = $parfums !== null ? oc_sort_perfumes($parfums) : oc_fetch_live_parfums($OPENCART_API_URL, $lang);
}

if ($slug !== '') {
    $normSlug = strtolower($slug);
    $matchSlug = $normSlug === 'twolions-birra-ipa' ? 'twolions-birra-lpa' : $normSlug;
    $products = array_values(array_filter($products, function ($p) use ($matchSlug) {
        if (strtolower((string)($p['slug'] ?? '')) === $matchSlug) return true;
        foreach (($p['formats'] ?? []) as $f) {
            if (strtolower((string)($f['slug'] ?? '')) === $matchSlug) return true;
        }
        return false;
    }));
}

echo json_encode([
    'success'  => true,
    'category' => $category !== '' ? $category : 'all',
    'count'    => count($products),
    'products' => $products,
], JSON_UNESCAPED_UNICODE);
`;
}

const localVars = loadEnvLocal();

const smtpHost =
  process.env.SMTP_HOST || localVars.SMTP_HOST || "mail.twolionsinternational.com";
const smtpPort =
  process.env.SMTP_PORT || localVars.SMTP_PORT || "465";
const smtpUser =
  process.env.SMTP_USER || localVars.SMTP_USER || "noreply@twolionsinternational.com";
const smtpPass =
  process.env.SMTP_PASS || process.env.SMTP_PASSWORD || localVars.SMTP_PASS || localVars.SMTP_PASSWORD || "";
const contactEmailTo =
  process.env.CONTACT_EMAIL_TO ||
  localVars.CONTACT_EMAIL_TO ||
  "info@twolionsinternational.com";
const contactEmailFrom =
  process.env.CONTACT_EMAIL_FROM ||
  localVars.CONTACT_EMAIL_FROM ||
  `Two Lions International <${smtpUser}>`;

const localNextCommand = join(
  process.cwd(),
  "node_modules",
  ".bin",
  process.platform === "win32" ? "next.cmd" : "next"
);

const nextCommand = existsSync(localNextCommand)
  ? localNextCommand
  : process.platform === "win32"
    ? "next.cmd"
    : "next";

const commandToRun =
  process.platform === "win32" ? `"${nextCommand}"` : nextCommand;

const result = spawnSync(commandToRun, ["build"], {
  env: {
    ...process.env,
    STATIC_EXPORT: "true",
    NEXT_PUBLIC_STATIC_EXPORT: "true",
  },
  shell: process.platform === "win32",
  stdio: "inherit",
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

// Genera automaticamente out/contact.php e out/api/contact/index.php
const outDir = resolve(process.cwd(), "out");
if (existsSync(outDir)) {
  const phpCode = generateContactPhp({
    smtpHost,
    smtpPort,
    smtpUser,
    smtpPass,
    contactEmailTo,
    contactEmailFrom,
  });

  const rootPhpPath = join(outDir, "contact.php");
  writeFileSync(rootPhpPath, phpCode, "utf-8");

  const apiContactDir = join(outDir, "api", "contact");
  mkdirSync(apiContactDir, { recursive: true });
  writeFileSync(
    join(apiContactDir, "index.php"),
    "<?php\nrequire_once __DIR__ . '/../../contact.php';\n",
    "utf-8"
  );

  console.log("\n✓ Generato out/contact.php e out/api/contact/index.php per il server ufficiale.");
  console.log(`  → Destinatario configurato (CONTACT_EMAIL_TO): ${contactEmailTo}`);
  console.log(`  → Mittente configurato (CONTACT_EMAIL_FROM): ${contactEmailFrom}\n`);

  const openCartApiUrl =
    process.env.OPENCART_API_URL ||
    localVars.OPENCART_API_URL ||
    "https://shop.twolionsinternational.com";
  const openCartApiSecret =
    process.env.OPENCART_API_SECRET ||
    localVars.OPENCART_API_SECRET ||
    "TwoLions_LiveSecret_2026_KeySecure";

  const openCartPhpCode = generateOpenCartProductsPhp({
    openCartApiUrl,
    openCartApiSecret,
  });

  writeFileSync(join(outDir, "opencart-products.php"), openCartPhpCode, "utf-8");

  const apiOpenCartDir = join(outDir, "api", "opencart-products");
  mkdirSync(apiOpenCartDir, { recursive: true });
  writeFileSync(
    join(apiOpenCartDir, "index.php"),
    "<?php\nrequire_once __DIR__ . '/../../opencart-products.php';\n",
    "utf-8"
  );

  console.log("✓ Generato out/opencart-products.php e out/api/opencart-products/index.php per il sync live OpenCart.\n");
}
