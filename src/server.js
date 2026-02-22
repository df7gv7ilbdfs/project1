const http = require('http');
const fs = require('fs');

const port = process.env.PORT || process.env.NODE_PORT || 3000;

const json = fs.readFileSync(`${__dirname}/books.json`);

const onRequest = (request, response) => {
    console.log(request.url);

    switch (request.url) {
        case '/books': {
            response.writeHead(200, { 'Content-Type': 'application/json' });
            response.write(json);
            response.end();
            break;
        }
        case '/deletebook': {
            break;
        }
        default: {

            const json = {
                message: 'The page you are looking for was not found.',
                id: 'NotFound'
            };

            response.writeHead(404, { 'Content-Type': 'application/json' });
            response.write(JSON.stringify(json));
            response.end();
            break;
        }
    }
};

http.createServer(onRequest).listen(port, () => {
    console.log(`Listening on 127.0.0.1:${port}`);
});