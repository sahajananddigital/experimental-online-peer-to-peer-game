# Backend Setup Guide

To run the Online Peer-to-Peer Quiz, you need a simple PHP script to handle game state synchronization.

## 1. Create the API File

Create a file named `quiz-api.php` on your server (hosted on a domain or localhost via XAMPP/MAMP).

## 2. Paste the Code

Copy the following code into `quiz-api.php`:

```php
<?php
// quiz-api.php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Cache-Control: no-cache, no-store, must-revalidate");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

$action = $_GET['action'] ?? '';
$room = $_GET['room'] ?? 'default';
$room = preg_replace('/[^a-zA-Z0-9_-]/', '', $room); // Sanitize

$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir)) mkdir($dataDir, 0777, true);

$stateFile = "$dataDir/room_{$room}_state.json";
$inboxFile = "$dataDir/room_{$room}_inbox.jsonl";

// --- 1. Host Writes State (Broadcast) ---
if ($action === 'send' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = file_get_contents('php://input');
    if ($input) {
        // Atomic write
        $temp = tempnam($dataDir, 'state_');
        file_put_contents($temp, $input);
        rename($temp, $stateFile);
        echo json_encode(['status' => 'ok']);
    }
}

// --- 2. Client Reads State (Long Polling) ---
elseif ($action === 'fetch') {
    $lastKnownTs = (int)($_GET['ts'] ?? 0);
    $startTime = time();
    
    // Poll for up to 25 seconds
    while (time() - $startTime < 25) {
        clearstatcache();
        if (file_exists($stateFile)) {
            $content = file_get_contents($stateFile);
            $data = json_decode($content, true);
            if ($data && isset($data['timestamp']) && $data['timestamp'] > $lastKnownTs) {
                echo $content;
                exit;
            }
        }
        usleep(200000); // 200ms sleep
    }
    echo json_encode(['status' => 'no_change']);
}

// --- 3. Client Sends Message (Join/Answer/Leave) -> Inbox ---
elseif ($action === 'client_msg' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    if ($data) {
        $wrapper = [
            'id' => uniqid(),
            'timestamp' => microtime(true),
            'data' => $data
        ];
        // Append to inbox
        file_put_contents($inboxFile, json_encode($wrapper) . "\n", FILE_APPEND | LOCK_EX);
        echo json_encode(['status' => 'sent']);
    }
}

// --- 4. Host Reads Inbox (Polling) ---
elseif ($action === 'fetch_inbox') {
    if (file_exists($inboxFile)) {
        readfile($inboxFile);
    }
}

else {
    echo json_encode(['error' => 'Invalid action']);
}
?>
```

## 3. Configure Frontend

Open `src/services/peer.js` and update `this.baseUrl` to point to your new file:

```javascript
this.baseUrl = 'https://your-domain.com/path/to/quiz-api.php';
```
