const http = require('http');

const server = http.createServer((req, res) => {
    res.writeHead(200, {'Content-Type': 'text/plain'});
    res.end('Hello, World!\n');
});

server.listen(0, () => {
    const addr = server.address();
    console.log(`Server running on http://localhost:${addr.port}/`);
});
