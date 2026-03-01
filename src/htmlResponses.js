const fs = require('fs'); // pull in the file system module

const index = fs.readFileSync(`${__dirname}/../client/client.html`);
const docs = fs.readFileSync(`${__dirname}/../client/docs.html`);
const css = fs.readFileSync(`${__dirname}/../client/style.css`);

/**
 * Serve static content (HTML/CSS/JS).
 */
const getIndex = (request, response) => {
    const body = request.method === 'HEAD' ? Buffer.from('') : index;
    response.writeHead(200, {
        'Content-Type': { 'Content-Type': 'text/html' },
        'Content-Length': body.length,
    });
    response.write(body);
    response.end();
};

/**
 * Serve static content (HTML/CSS/JS).
 */
const getCSS = (request, response) => {

    if (request.method === 'HEAD') {
        response.writeHead(200, {
            "Content-Type": "application/json",
            "Content-Length": 0
        });

        response.end("");
        return;
    }

    response.writeHead(200, { 'Content-Type': 'text/css' });
    response.write(css);
    response.end();
};

/**
 * Serve static content (HTML/CSS/JS).
 */
const getDocs = (request, response) => {
    const body = request.method === 'HEAD' ? Buffer.from('') : docs;
    response.writeHead(200, {
        'Content-Type': { 'Content-Type': 'text/html' },
        'Content-Length': body.length,
    });
    response.write(body);
    response.end();
};

module.exports = {
    getIndex,
    getCSS,
    getDocs,
};