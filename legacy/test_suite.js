// Simple Test Framework
const resultsDiv = document.getElementById('results');

function assert(condition, message) {
    const div = document.createElement('div');
    div.className = 'test-case ' + (condition ? 'pass' : 'fail');
    div.textContent = (condition ? '[PASS] ' : '[FAIL] ') + message;
    resultsDiv.appendChild(div);
}

function runTests() {
    console.log("Running Tests...");

    // Access exposed logic
    const Logic = window.GameLogic;
    if (!Logic) {
        assert(false, "GameLogic not exposed via window.GameLogic");
        return;
    }

    // --- TEST 1: Collision Detection ---
    const p1 = { x: 100, y: 100, id: 'p1', isIt: true };
    const p2 = { x: 100, y: 130, id: 'p2', isIt: false }; // Distance 30 (Radius is 20, so 2*20=40 threshold)

    // Mock gameState
    Logic.setGameState({
        players: { 'p1': p1, 'p2': p2 },
        hostId: 'p1'
    });

    // Check collision (should be true as dist < 40)
    // Note: checkCollisions relies on configured CONFIG
    const tagEvent = Logic.checkCollisions();
    assert(tagEvent !== null, "Collision should be detected between p1 and p2");
    assert(p1.isIt === false, "Tagger should no longer be IT");
    assert(p2.isIt === true, "Victim should become IT");


    // --- TEST 2: Cooldown ---
    const p3 = { x: 200, y: 200, id: 'p3', isIt: true };
    const p4 = { x: 200, y: 200, id: 'p4', isIt: false }; // Overlapping

    Logic.setGameState({
        players: { 'p3': p3, 'p4': p4 },
        hostId: 'p3'
    });

    // Manually trigger immediate collision
    // First swap
    const event1 = Logic.handleTag(p3, p4);
    assert(event1 !== null, "First tag should succeed");

    // Immediate second swap should fail due to cooldown
    const event2 = Logic.handleTag(p4, p3);
    assert(event2 === null, "Immediate re-tag should fail due to cooldown");


    // --- TEST 3: World Bounds (Validation) ---
    // This is hard to unit test without mocking the physics loop, but we can verify CONFIG exists
    assert(window.CONFIG.canvasWidth > 0, "CONFIG.canvasWidth should be defined");

}

// Wait for script to load
setTimeout(runTests, 500);
