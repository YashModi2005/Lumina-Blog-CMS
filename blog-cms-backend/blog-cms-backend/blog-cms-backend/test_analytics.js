const http = require('http');

async function test(path) {
    return new Promise((resolve) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: 'GET',
            headers: {
                'x-role': 'admin'
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                console.log(`Path: ${path} | Status: ${res.statusCode}`);
                console.log(`Response: ${data.substring(0, 100)}...`);
                resolve();
            });
        });

        req.on('error', (e) => {
            console.error(`problem with request: ${e.message}`);
            resolve();
        });

        req.end();
    });
}

async function main() {
    await test('/');
    await test('/blogs');
    await test('/api/analytics/stats');
}

main();
