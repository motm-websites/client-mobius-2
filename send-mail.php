<?php
/**
 * MOBIUS+ enquiry form handler.
 *
 * Plain PHP (7.4+) using the built-in mail() function only:
 * no Composer, no libraries, no external services or APIs.
 *
 * Receives the contact form from index.html (and demo/index.html),
 * validates it, applies basic spam protection and emails the enquiry.
 */

// ==========================================================================
// CLIENT: set these before going live
// ==========================================================================
$to_email   = 'enquiries@YOUR-DOMAIN.com';   // where enquiries are delivered
$from_email = 'no-reply@YOUR-DOMAIN.com';    // must be an address on the site's own domain
$subject    = 'New MOBIUS+ enquiry';
$site_name  = 'MOBIUS+';
// ==========================================================================

// Spam-protection settings
$min_seconds      = 3;     // reject submissions sent faster than this after the page loaded
$rate_limit_max   = 5;     // max submissions per IP address ...
$rate_limit_window = 600;  // ... within this many seconds (10 minutes)

// Messages returned to the page (the same wording the form already uses)
$msg_invalid = 'Please complete all required fields, use a valid work email and confirm your consent.';
$msg_failed  = 'Your enquiry could not be sent. Please try again.';

// Page the visitor returns to when JavaScript is not used
$return_page = 'index.html';

// Allowed values for the select fields
$interests  = array('Insurance', 'OEM', 'Financing', 'Compliance', 'Technology');
$portfolios = array('Single cohort or pilot population', 'Regional portfolio', 'National portfolio', 'Multi-country portfolio', 'Prefer not to say');

// Maximum length of each field (characters)
$max_len = array(
    'name'         => 100,
    'email'        => 254,
    'organization' => 150,
    'role'         => 100,
    'country'      => 100,
    'interest'     => 20,
    'portfolio'    => 60,
    'challenge'    => 5000,
    'consent'      => 10,
);

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

/** True when the request was sent by the page's JavaScript (fetch/XHR). */
function wants_json()
{
    $accept = isset($_SERVER['HTTP_ACCEPT']) ? $_SERVER['HTTP_ACCEPT'] : '';
    return stripos($accept, 'application/json') !== false || !empty($_SERVER['HTTP_X_REQUESTED_WITH']);
}

/** Send the response: JSON for JavaScript requests, otherwise redirect back to the form. */
function respond($ok, $status, $error = '')
{
    global $return_page;
    if (wants_json()) {
        http_response_code($status);
        header('Content-Type: application/json; charset=UTF-8');
        header('Cache-Control: no-store');
        echo json_encode($ok ? array('ok' => true) : array('ok' => false, 'error' => $error));
    } else {
        // The fragment shows the matching message even when JavaScript is off.
        header('Location: ' . $return_page . ($ok ? '?sent=1#form-sent' : '?error=1#form-error'), true, 303);
    }
    exit;
}

/** Cut a UTF-8 string to $max characters (works without the mbstring extension). */
function limit_length($value, $max)
{
    if (function_exists('mb_substr')) {
        return mb_substr($value, 0, $max, 'UTF-8');
    }
    return preg_match('/^.{0,' . (int) $max . '}/us', $value, $m) ? $m[0] : substr($value, 0, $max);
}

/** Read one field: string only, valid UTF-8, trimmed, length-limited. */
function field($name)
{
    global $max_len;
    $value = isset($_POST[$name]) && is_string($_POST[$name]) ? $_POST[$name] : '';
    if (!preg_match('//u', $value)) {
        $value = '';                                   // reject invalid UTF-8
    }
    return trim(limit_length(trim($value), $max_len[$name]));
}

/** Single-line value: no CR/LF or other control characters (safe for headers and the body). */
function one_line($value)
{
    return trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $value));
}

/** Multi-line value for the body: normalised line breaks, no other control characters. */
function multi_line($value)
{
    $value = str_replace(array("\r\n", "\r"), "\n", $value);
    return trim(preg_replace('/[\x00-\x08\x0B-\x1F\x7F]+/u', ' ', $value));
}

/** Encode a header value as UTF-8 if it is not plain ASCII. */
function encode_header($value)
{
    $value = one_line($value);
    return preg_match('/[^\x20-\x7E]/', $value) ? '=?UTF-8?B?' . base64_encode($value) . '?=' : $value;
}

/**
 * Basic per-IP rate limit, stored in a small file in the system temp folder.
 * Returns false when the limit is reached. If the file cannot be used the
 * check is skipped, so real enquiries are never blocked by a server setting.
 */
function within_rate_limit($ip, $max, $window)
{
    $file = rtrim(sys_get_temp_dir(), '/\\') . DIRECTORY_SEPARATOR . 'mobius-form-rate-limit.json';
    $fh = @fopen($file, 'c+');
    if (!$fh) {
        return true;
    }
    if (!flock($fh, LOCK_EX)) {
        fclose($fh);
        return true;
    }
    $data = json_decode(stream_get_contents($fh), true);
    if (!is_array($data)) {
        $data = array();
    }
    $now = time();
    foreach ($data as $key => $times) {                // drop expired entries
        $data[$key] = array_values(array_filter((array) $times, function ($t) use ($now, $window) {
            return is_int($t) && $t > $now - $window;
        }));
        if (!$data[$key]) {
            unset($data[$key]);
        }
    }
    $key = hash('sha256', $ip);                        // store a hash, not the IP address
    $allowed = !isset($data[$key]) || count($data[$key]) < $max;
    if ($allowed) {
        $data[$key][] = $now;
    }
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($data));
    fflush($fh);
    flock($fh, LOCK_UN);
    fclose($fh);
    return $allowed;
}

// --------------------------------------------------------------------------
// 1. POST only
// --------------------------------------------------------------------------
if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    header('Content-Type: text/plain; charset=UTF-8');
    echo 'Method Not Allowed';
    exit;
}

// --------------------------------------------------------------------------
// 2. Honeypot: a hidden "website" field that people never fill in.
//    If it has a value, pretend it worked and send nothing.
// --------------------------------------------------------------------------
if (isset($_POST['website']) && trim((string) $_POST['website']) !== '') {
    respond(true, 200);
}

// --------------------------------------------------------------------------
// 3. Rate limit per IP address
// --------------------------------------------------------------------------
$ip = isset($_SERVER['REMOTE_ADDR']) ? one_line($_SERVER['REMOTE_ADDR']) : 'unknown';
if (!within_rate_limit($ip, $rate_limit_max, $rate_limit_window)) {
    respond(false, 429, $msg_failed);
}

// --------------------------------------------------------------------------
// 4. Time check: form_ts is the page-load time (milliseconds) set by the
//    page's JavaScript. Submissions faster than $min_seconds are rejected.
//    (Without JavaScript the field is empty and this check is skipped.)
// --------------------------------------------------------------------------
$ts = isset($_POST['form_ts']) ? trim((string) $_POST['form_ts']) : '';
if ($ts !== '') {
    if (!ctype_digit($ts)) {
        respond(false, 400, $msg_failed);
    }
    $elapsed = time() - ((int) $ts / 1000);
    if ($elapsed >= 0 && $elapsed < $min_seconds) {   // a negative value means the visitor's clock is ahead: allow
        respond(false, 400, $msg_failed);
    }
}

// --------------------------------------------------------------------------
// 5. Read and validate the 9 fields (the same rules as the page)
// --------------------------------------------------------------------------
$name         = one_line(field('name'));
$email        = one_line(field('email'));
$organization = one_line(field('organization'));
$role         = one_line(field('role'));
$country      = one_line(field('country'));
$interest     = one_line(field('interest'));
$portfolio    = one_line(field('portfolio'));
$challenge    = multi_line(field('challenge'));
$consent      = field('consent');

$valid = $name !== '' && $organization !== '' && $role !== '' && $country !== ''
    && filter_var($email, FILTER_VALIDATE_EMAIL) !== false
    && in_array($interest, $interests, true)
    && ($portfolio === '' || in_array($portfolio, $portfolios, true))
    && $consent !== '';

if (!$valid) {
    respond(false, 400, $msg_invalid);
}

// --------------------------------------------------------------------------
// 6. Build and send the email (plain text, UTF-8)
// --------------------------------------------------------------------------
$page = isset($_SERVER['HTTP_REFERER']) ? limit_length(one_line($_SERVER['HTTP_REFERER']), 500) : 'Not available';

$body = implode("\r\n", array(
    'New enquiry from the ' . one_line($site_name) . ' website',
    '',
    'Name:                       ' . $name,
    'Work email:                 ' . $email,
    'Organization:               ' . $organization,
    'Role:                       ' . $role,
    'Country:                    ' . $country,
    'Primary business interest:  ' . $interest,
    'Portfolio size band:        ' . ($portfolio !== '' ? $portfolio : 'Not provided'),
    'Privacy consent:            Yes',
    '',
    'Business challenge:',
    $challenge !== '' ? str_replace("\n", "\r\n", $challenge) : 'Not provided',
    '',
    '----------------------------------------',
    'Submitted:  ' . gmdate('Y-m-d H:i:s') . ' UTC',
    'Page:       ' . $page,
    'IP address: ' . $ip,
));

$from = one_line($from_email);
$headers = implode("\r\n", array(
    'From: ' . encode_header($site_name) . ' <' . $from . '>',   // never user input
    'Reply-To: ' . $email,                                       // the visitor (validated, single line)
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
));

// Envelope sender (-f) helps SPF checks on Linux hosts; Windows ignores it.
$params = (DIRECTORY_SEPARATOR === '/' && filter_var($from, FILTER_VALIDATE_EMAIL)) ? '-f' . $from : '';

$sent = @mail(one_line($to_email), encode_header($subject), $body, $headers, $params);

if (!$sent) {
    respond(false, 500, $msg_failed);
}
respond(true, 200);
