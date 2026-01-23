<?php
// 1. CORS & Headers - MUST be first
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Cache-Control: no-cache');

// Handle Preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// 2. Configuration
$MAX_PAYLOAD_SIZE = 50 * 1024; // 50KB
$DATA_RETENTION_HOURS = 24;
$SSE_LOOP_LIMIT = 25; // Run for 25s max to avoid 504 Timeouts (Client auto-reconnects)

// Ensure data directory
$dataDir = __DIR__ . '/data';
if (!file_exists($dataDir)) {
    mkdir($dataDir, 0755, true);
    file_put_contents("$dataDir/.htaccess", "Deny from all");
}

// Garbage Collection (1% chance)
if (rand(1, 100) === 1) {
    foreach (glob("$dataDir/*") as $file) {
        if (is_file($file) && (time() - filemtime($file) > $DATA_RETENTION_HOURS * 3600)) {
            if (basename($file) !== '.htaccess')
                unlink($file);
        }
    }
}

$action = $_GET['action'] ?? '';
$roomId = $_GET['room'] ?? '';
// Sanitize ID
$roomId = preg_replace('/[^a-zA-Z0-9]/', '', $roomId);

// --- HOST: Sync State ---
if ($action === 'send' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$roomId) {
        http_response_code(400);
        die(json_encode(['error' => 'No ID']));
    }

    if ((int) $_SERVER['CONTENT_LENGTH'] > $MAX_PAYLOAD_SIZE) {
        http_response_code(413);
        die(json_encode(['error' => 'Too Big']));
    }

    $file = "$dataDir/$roomId.json";
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);

    if (!$data) {
        http_response_code(400);
        die(json_encode(['error' => 'Bad JSON']));
    }

    // Atomic-ish write
    file_put_contents($file, json_encode($data));
    echo json_encode(['status' => 'ok']);
    exit;
}

// --- CLIENT: Send Message ---
if ($action === 'client_msg' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$roomId) {
        http_response_code(400);
        die();
    }

    $file = "$dataDir/{$roomId}_inbox.txt";
    $input = file_get_contents('php://input');
    $decoded = json_decode($input, true);
    if (!$decoded)
        die();

    $entry = json_encode(['timestamp' => microtime(true), 'data' => $decoded]) . "\n";

    // Rotate if big
    if (file_exists($file) && filesize($file) > 2 * 1024 * 1024)
        file_put_contents($file, "");

    file_put_contents($file, $entry, FILE_APPEND);
    echo json_encode(['status' => 'sent']);
    exit;
}

// --- SIMPLE FETCH (POLLING) ---
// High-performance non-blocking read for "Short Polling" architecture.
// Best for servers with limited PHP processes (avoids thread exhaustion).
if ($action === 'fetch') {
    if (!$roomId) {
        http_response_code(400);
        die();
    }
    $file = "$dataDir/$roomId.json";

    if (file_exists($file)) {
        header('Content-Type: application/json');
        readfile($file);
    } else {
        echo json_encode(['status' => 'waiting']);
    }
    exit;
}

// --- FETCH INBOX (POLLING) ---
if ($action === 'fetch_inbox') {
    if (!$roomId) {
        http_response_code(400);
        die();
    }
    $file = "$dataDir/{$roomId}_inbox.txt";

    // Check checksum or just return last X lines?
    // For polling, we might just return the whole file (it's rotated anyway)
    // Or simpler: Client tracks "last timestamp" and we filter?
    // Let's just return the whole file for now (simple & robust for small inboxes)
    if (file_exists($file)) {
        header('Content-Type: text/plain');
        readfile($file);
    }
    exit;
}

// --- SSE STREAMS (Legacy/Fallback) ---
if ($action === 'stream_inbox' || $action === 'stream') {
    // Disable Buffering for Real-time
    if (function_exists('apache_setenv'))
        apache_setenv('no-gzip', 1);
    ini_set('output_buffering', 'off');
    ini_set('zlib.output_compression', false);

    header('Content-Type: text/event-stream');
    header('Connection: keep-alive');
    header('X-Accel-Buffering: no'); // Nginx specific

    // Initial heartbeat to flush headers
    echo ": connected\n\n";
    ob_flush();
    flush();

    if (!$roomId) {
        echo "data: " . json_encode(['error' => 'Missing room']) . "\n\n";
        exit;
    }

    $isInbox = ($action === 'stream_inbox');
    $file = $isInbox ? "$dataDir/{$roomId}_inbox.txt" : "$dataDir/$roomId.json";

    $lastPos = 0;
    $lastMod = 0;

    // If Inbox, start from end
    if ($isInbox && file_exists($file))
        $lastPos = filesize($file);

    $start = time();

    while (true) {
        // Stop before timeout
        if (time() - $start >= $SSE_LOOP_LIMIT)
            break;

        clearstatcache();
        if (file_exists($file)) {
            if ($isInbox) {
                // --- INBOX LOGIC ---
                $currentSize = filesize($file);
                if ($currentSize < $lastPos)
                    $lastPos = 0; // Rotated

                if ($currentSize > $lastPos) {
                    $handle = fopen($file, "r");
                    fseek($handle, $lastPos);
                    $newContent = fread($handle, $currentSize - $lastPos);
                    fclose($handle);
                    $lastPos = $currentSize;

                    $lines = explode("\n", $newContent);
                    foreach ($lines as $line) {
                        if (trim($line)) {
                            $p = json_decode($line, true);
                            if ($p)
                                echo "data: " . json_encode($p['data']) . "\n\n";
                        }
                    }
                    ob_flush();
                    flush();
                }
            } else {
                // --- STATE LOGIC ---
                $currentMod = filemtime($file);
                if ($currentMod > $lastMod) {
                    $lastMod = $currentMod;
                    echo "data: " . file_get_contents($file) . "\n\n";
                    ob_flush();
                    flush();
                }
            }
        }

        // Frequent Heartbeat (every 5s) to keep connection alive
        if ((time() - $start) % 5 == 0) {
            echo ": hb\n\n";
            ob_flush();
            flush();
        }

        // 100ms polling for instant feel
        usleep(100000);
    }
    exit;
}

echo json_encode(['status' => 'MindSync Optimized API']);
?>