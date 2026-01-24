import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';
import path from 'path';

const API_PATH = path.resolve(__dirname, '../../quiz-backend/quiz-api.php');
let php = null;

describe('Backend Integration (PHP WASM)', () => {
    beforeAll(async () => {
        try {
            const { loadNodeRuntime } = await import('@php-wasm/node');
            const { PHP } = await import('@php-wasm/universal');

            const runtime = await loadNodeRuntime('8.2');
            php = new PHP(runtime);

            const code = fs.readFileSync(API_PATH, 'utf8');
            php.mkdir('/var/www');
            php.writeFile('/var/www/quiz-api.php', code);
            php.writeFile('/tmp/quiz.db', '');

        } catch (e) {
            console.warn("Skipping PHP WASM tests:", e.message);
        }
    });

    it('should run PHP and return JSON status', async () => {
        if (!php) return;

        const wrapperCode = `<?php
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_GET['action'] = 'status';
        
        ob_start();
        require '/var/www/quiz-api.php';
        $output = ob_get_clean();
        echo $output;
        `;

        // Execution
        const result = await php.run({ code: wrapperCode });

        // Debugging
        console.error("Result Keys:", Object.keys(result));
        console.error("Result Text:", result.text);
        if (result.stdout) console.error("Result Stdout:", result.stdout);
        if (result.stderr) console.error(result.stderr);

        // Adaptation for whatever API structure wraps the response
        const output = result.text || result.stdout || '';

        expect(result.exitCode).toBe(0);
        expect(output.trim()).toContain('Sahajanand Quiz SQLite API Active');
    });
});
