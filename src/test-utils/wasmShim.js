import fs from 'fs';
import path from 'path';

let php = null;

export async function getPhpInstance() {
    if (php) return php;

    try {
        const { loadNodeRuntime } = await import('@php-wasm/node');
        const { PHP } = await import('@php-wasm/universal');

        const runtime = await loadNodeRuntime('8.2');
        php = new PHP(runtime);

        // Mount API
        const apiPath = path.resolve(__dirname, '../../quiz-backend/quiz-api.php');
        global.PHP_API_PATH = apiPath;
        let code = fs.readFileSync(apiPath, 'utf8');

        // Expose code globally for runPhpRequest
        global.PHP_CODE = code;

        // PATCH: Redirect php://input to global variable for testing (Use replaceAll for safety)
        code = code.replaceAll("file_get_contents('php://input')", "$GLOBAL_INPUT_BUFFER ?? ''");

        // PATCH: Disable Long Polling Loops for Tests (Force Short Polling)
        // fetch_inbox: loop becomes simple block (run once)
        code = code.replace('while (time() - $start < 25)', 'if(true)');
        // fetch: wait loop becomes foreach (run once)
        code = code.replace('while (true)', 'foreach([1] as $_)');
        // fetch: break condition
        code = code.replace('while (time() - $start > 10)', 'if(false)');
        // Remove sleeps
        code = code.replace(/usleep\(\d+\);/g, '');

        php.mkdir('/var/www');
        php.writeFile('/var/www/quiz-api.php', code);
        php.writeFile('/tmp/quiz.db', '');

        return php;
    } catch (e) {
        console.error("WASM Init Failed:", e);
        return null; // Signals failure/skip
    }
}

export async function runPhpRequest(php, method, queryParams = {}, body = null, phpCode = null) {
    if (!php) return null;

    // Build $_GET assignments
    const getAssigns = Object.entries(queryParams).map(([k, v]) => `$_GET['${k}'] = '${v}';`).join('\n');

    let processedBody = '';
    if (body) {
        processedBody = typeof body === 'string' ? body : JSON.stringify(body);
        processedBody = processedBody.replace(/'/g, "\\'");
    }

    // Dynamic Wrapper
    const wrapper = `<?php
    $_SERVER['REQUEST_METHOD'] = '${method}';
    ${getAssigns}
    
    // Mock Input Buffer
    $GLOBAL_INPUT_BUFFER = '${processedBody}';
    
    // Set content length if needed (some scripts check it)
    $_SERVER['CONTENT_LENGTH'] = strlen($GLOBAL_INPUT_BUFFER);
    
    // Direct execution - output goes to stdout which we capture
    require '/var/www/quiz-api.php';
    `;

    // Debug wrapper code
    console.log("Wrapper:", wrapper);

    const result = await php.run({ code: wrapper });
    console.log("PHP Run Result:", result);

    const textOutput = new TextDecoder().decode(result.bytes);

    try {
        // Find JSON in output (ignore warnings/headers if mixed)
        const jsonMatch = textOutput ? textOutput.match(/\{.*\}/s) : null;
        if (jsonMatch) return JSON.parse(jsonMatch[0]);
        return textOutput; // Fallback
    } catch (e) {
        return textOutput;
    }
}
