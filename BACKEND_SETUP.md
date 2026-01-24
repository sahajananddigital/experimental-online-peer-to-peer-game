# Backend Setup Guide (SQLite Version)

To run the Online Peer-to-Peer Quiz, you need a PHP environment with **SQLite** support.

## 1. Create the API File

Create a file named `quiz-api.php` on your server (hosted on a domain or localhost via XAMPP/MAMP).

## 2. Paste the Code

Copy the following code into `quiz-api.php`. This code handles game state synchronization and messaging using a high-performance SQLite database.

```php
<?php
// 1. CORS & Headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Cache-Control: no-cache');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// 2. Configuration
$DB_FILE = __DIR__ . '/data/quiz.db';
$MAX_PAYLOAD_SIZE = 50 * 1024; // 50KB
$DATA_RETENTION_HOURS = 5; // Aggressive cleanup

// Ensure data directory
if (!file_exists(dirname($DB_FILE))) {
    mkdir(dirname($DB_FILE), 0755, true);
    file_put_contents(dirname($DB_FILE) . "/.htaccess", "Deny from all");
}

// 3. SQLite Connection & Schema
try {
    $db = new PDO("sqlite:$DB_FILE");
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->setAttribute(PDO::ATTR_TIMEOUT, 5); // Wait 5s for lock

    // Performance & Maintenance
    $db->exec("PRAGMA journal_mode = WAL;"); // High Concurrency
    $db->exec("PRAGMA auto_vacuum = FULL;"); // Auto-shrink file size

    $db->exec("CREATE TABLE IF NOT EXISTS rooms (
        room_id TEXT PRIMARY KEY, 
        state TEXT, 
        updated_at REAL
    )");
    $db->exec("CREATE TABLE IF NOT EXISTS inbox (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id TEXT,
        sender TEXT,
        payload TEXT,
        timestamp REAL,
        created_at INTEGER
    )");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_inbox_room ON inbox(room_id);");

} catch (PDOException $e) {
    http_response_code(500);
    die(json_encode(['error' => 'Database Error', 'details' => $e->getMessage()]));
}


// Garbage Collection (5% chance) - Delete old rooms/messages > 5h
if (rand(1, 20) === 1) {
    $cutoff = time() - ($DATA_RETENTION_HOURS * 3600);
    $db->exec("DELETE FROM rooms WHERE updated_at < $cutoff");
    $db->exec("DELETE FROM inbox WHERE created_at < $cutoff");
}

$action = $_GET['action'] ?? '';
$roomId = $_GET['room'] ?? '';
$roomId = preg_replace('/[^a-zA-Z0-9]/', '', $roomId); // Sanitize

// --- ACTIONS ---

// 1. HOST: Update Game State (send)
if ($action === 'send' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$roomId) { http_response_code(400); die(); }
    if ((int) $_SERVER['CONTENT_LENGTH'] > $MAX_PAYLOAD_SIZE) { http_response_code(413); die(); }

    $input = file_get_contents('php://input');
    if (!json_decode($input)) { http_response_code(400); die(json_encode(['error' => 'Bad JSON'])); }

    $stmt = $db->prepare("INSERT OR REPLACE INTO rooms (room_id, state, updated_at) VALUES (:id, :state, :time)");
    $stmt->execute([':id' => $roomId, ':state' => $input, ':time' => microtime(true)]);

    echo json_encode(['status' => 'ok']);
    exit;
}

// 2. CLIENT: Send Message (client_msg)
if ($action === 'client_msg' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$roomId) { http_response_code(400); die(); }

    $input = file_get_contents('php://input');
    $decoded = json_decode($input, true);
    if (!$decoded) die(); // Silent fail

    $stmt = $db->prepare("INSERT INTO inbox (room_id, sender, payload, timestamp, created_at) VALUES (:rid, :sender, :payload, :ts, :created)");
    $stmt->execute([
        ':rid' => $roomId,
        ':sender' => $decoded['sender'] ?? 'anon',
        ':payload' => $input,
        ':ts' => microtime(true),
        ':created' => time()
    ]);

    echo json_encode(['status' => 'sent']);
    exit;
}

// 2.5 HOST: Cleanup Room (cleanup)
if ($action === 'cleanup') {
    if (!$roomId) {
        http_response_code(400);
        die();
    }

    $stmt = $db->prepare("DELETE FROM rooms WHERE room_id = :id");
    $stmt->execute([':id' => $roomId]);

    $stmt = $db->prepare("DELETE FROM inbox WHERE room_id = :id");
    $stmt->execute([':id' => $roomId]);

    echo json_encode(['status' => 'cleaned']);
    exit;
}

// 3. CLIENT: Poll Game State (Long Polling / Wait-for-Change)
if ($action === 'fetch') {
    if (!$roomId) { http_response_code(400); die(); }

    $clientTs = isset($_GET['ts']) ? (float) $_GET['ts'] : 0;
    $start = time();

    // Wait for up to 10 seconds for a change
    while (true) {
        $stmt = $db->prepare("SELECT state, updated_at FROM rooms WHERE room_id = :id");
        $stmt->execute([':id' => $roomId]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($row) {
            if ($row['updated_at'] > $clientTs) {
                header('Content-Type: application/json');
                echo json_encode(['timestamp' => (float) $row['updated_at'], 'state' => json_decode($row['state'])]);
                exit;
            }
        }
        
        // Short Polling Mode: Exit immediately if no new data
        if (isset($_GET['wait']) && $_GET['wait'] == '0') break;

        // Long Polling Mode: Wait up to 10s
        if (time() - $start > 10) break;

        usleep(200000);
    }
    echo json_encode(['status' => 'no_change']);
    exit;
}

// 4. HOST: Poll Inbox (Long Polling)
if ($action === 'fetch_inbox') {
    if (!$roomId) { http_response_code(400); die(); }

    $lastId = (int)($_GET['last_id'] ?? 0);
    $start = time();

    // Loop for ~25s
    while (time() - $start < 25) {
        $stmt = $db->prepare("SELECT id, payload, timestamp, sender FROM inbox WHERE room_id = :id AND id > :lid ORDER BY id ASC");
        $stmt->execute([':id' => $roomId, ':lid' => $lastId]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        if ($rows) {
            header('Content-Type: text/plain');
            foreach ($rows as $row) {
                $wrapper = [
                    'id' => (int) $row['id'], 
                    'timestamp' => (float) $row['timestamp'],
                    'data' => json_decode($row['payload'])
                ];
                echo json_encode($wrapper) . "\n";
            }
            exit;
        }
        usleep(500000); // 500ms
    }
    echo ""; 
    exit;
}

echo json_encode(['status' => 'Sahajanand Quiz SQLite API Active']);
?>
```

## 3. Configure Frontend

Open `src/services/peer.js` and update `this.baseUrl` to point to your new file:

```javascript
this.baseUrl = 'https://your-domain.com/path/to/quiz-api.php';
```
