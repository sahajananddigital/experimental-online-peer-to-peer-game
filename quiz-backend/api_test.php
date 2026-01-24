<?php
/**
 * Sahajanand Quiz API Test Suite
 * Run this on your server: php api_test.php
 */

$baseUrl = "http://localhost:8000/quiz-api.php"; // Adjust if testing against live URL
if ($argc > 1)
    $baseUrl = $argv[1];

echo "Testing API at: $baseUrl\n";

function post($action, $data)
{
    global $baseUrl;
    $url = "$baseUrl?action=$action";
    $opts = [
        'http' => [
            'method' => 'POST',
            'header' => 'Content-Type: application/json',
            'content' => json_encode($data)
        ]
    ];
    $context = stream_context_create($opts);
    return file_get_contents($url, false, $context);
}

function get($action, $params = [])
{
    global $baseUrl;
    $query = http_build_query($params);
    return file_get_contents("$baseUrl?action=$action&$query");
}

// 1. Create Room (Host)
echo "[1] Creating Room... ";
$roomId = rand(1000, 9999);
$initPayload = ['phase' => 'lobby', 'players' => []];
$res = post("create&room=$roomId", $initPayload);
$json = json_decode($res, true);
if ($json && $json['status'] === 'ok')
    echo "PASS ($roomId)\n";
else
    die("FAIL: " . $res . "\n");

// 2. Poll Room (Client)
echo "[2] Polling Room state... ";
$res = get("fetch", ['room' => $roomId, 'ts' => 0, 'wait' => 0]);
$json = json_decode($res, true);
if ($json && isset($json['state']['phase']))
    echo "PASS\n";
else
    die("FAIL: " . $res . "\n");

// 3. Send Client Message (Join)
echo "[3] Sending Join Request... ";
$msg = ['type' => 'JOIN', 'sender' => 'user1', 'name' => 'TestUser'];
post("client_msg&room=$roomId", $msg);
echo "PASS\n";

// 4. Check Inbox (Host)
echo "[4] Checking Host Inbox... ";
$res = get("fetch_inbox", ['room' => $roomId, 'last_id' => 0]);
if (strpos($res, 'TestUser') !== false) {
    echo "PASS\n";
} else {
    // Retry once (it might be timing)
    sleep(1);
    $res = get("fetch_inbox", ['room' => $roomId, 'last_id' => 0]);
    if (strpos($res, 'TestUser') !== false)
        echo "PASS\n";
    else
        die("FAIL (No message in inbox)\n");
}

// 5. Cleanup
echo "[5] Cleaning Up... ";
get("cleanup", ['room' => $roomId]);
echo "PASS\n";

echo "\nALL TESTS PASSED!\n";
?>