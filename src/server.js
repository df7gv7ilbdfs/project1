const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const query = require('querystring');

const { getIndex, getCSS, getDocs } = require('./htmlResponses');
const { respondJSON } = require('./jsonResponses.js');

const PORT = process.env.PORT || 3000;

let books = [];

/**
 * Load books.json once at startup and store in memory.
 */
function loadBooks() {
  const filePath = path.join(__dirname, 'books.json');
  const raw = fs.readFileSync(filePath, 'utf8');
  books = JSON.parse(raw);
}

// Load JSON into memory at startup
loadBooks();

const parseBody = (request, response, handler) => {
  // The request will come in in pieces. We will store those pieces in this
  // body array.
  const body = [];

  // The body reassembly process is event driven, much like when we are streaming
  // media like videos, etc. We will set up a few event handlers. This first one
  // is for if there is an error. If there is, write it to the console and send
  // back a 400-Bad Request error to the client.
  request.on('error', (err) => {
    console.dir(err);
    response.statusCode = 400;
    response.end();
  });

  // The second possible event is the "data" event. This gets fired when we
  // get a piece (or "chunk") of the body. Each time we do, we will put it in
  // the array. We will always recieve these chunks in the correct order.
  request.on('data', (chunk) => {
    body.push(chunk);
  });

  // The final event is when the request is finished sending and we have recieved
  // all of the information. When the request "ends", we can proceed. Turn the body
  // array into a single entity using Buffer.concat, then turn that into a string.
  // Once we have that string, we can check the request's content-type header to see
  // if it is in URL Encoded or JSON format, and parse it properly. If it's in neither
  // we can send back an error to the user.
  request.on('end', () => {
    const bodyString = Buffer.concat(body).toString();
    const type = request.headers['content-type'];
    if (type === 'application/x-www-form-urlencoded') {
      request.body = query.parse(bodyString);
    } else if (type === 'application/json') {
      request.body = JSON.parse(bodyString);
    } else {
      response.writeHead(400, { 'Content-Type': 'application/json' });
      response.write(JSON.stringify({ error: 'invalid data format' }));
      return response.end();
    }

    console.log(JSON.stringify(request.body))

    // Once we have the bodyParams object, we will call the handler function. We then
    // proceed much like we would with a GET request.
    handler(request, response);
  });
};

function parseNumberMaybe(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

function addBook(request, response) {

  const resonpseuired = ['title', 'author', 'country', 'language', 'pages', 'year'];
  for (const key of resonpseuired) {
    if (request.body[key] === undefined || request.body[key] === null || request.body[key] === '') {
      return respondJSON(request, response, 400, { message: `Missing resonpseuired field: ${key}` });
    }
  }

  const pages = parseNumberMaybe(request.body.pages);
  const year = parseNumberMaybe(request.body.year);
  if (!Number.isFinite(pages) || pages <= 0) return respondJSON(request, response, 400, { message: 'pages must be a positive number.' });
  if (!Number.isFinite(year)) return respondJSON(request, response, 400, { message: 'year must be a number.' });

  books.push(request.body);

  return respondJSON(request, response, 201, request.body);
}

function deleteBook(request, response) {

  const title = request.body["title"];

  const idx = books.findIndex((b) => b.title === title);

  if (idx !== -1) {
    books.splice(idx, 1);
    return respondJSON(request, response, 201, { message: "the book has been removed" });
  } else {
    return respondJSON(request, response, 204, { message: "no content found" });
  }
}

function getBooksValues(key) {
  const data = [];

  for (const book of books) {
    if (book[key]) {
      data.push(book[key]);
    }
  }

  return data;
}

const server = http.createServer((request, response) => {
  console.log(request.url);

  const protocol = request.connection.encrypted ? 'https' : 'http';
  const parsedUrl = new URL(request.url, `${protocol}://${request.headers.host}`);


  if (request.method === 'GET' || request.method === 'HEAD') {
    // get main page
    if (parsedUrl.pathname === '/') {
      return getIndex(request, response);
    }

    //get css
    if (parsedUrl.pathname === '/style.css') {
      return getCSS(request, response);
    }

    // get api docs page
    if (parsedUrl.pathname === '/docs.html') {
      return getDocs(request, response);
    }

    // get all book titles
    if (parsedUrl.pathname === '/api/book-titles') {

      if (request.method === 'HEAD') {
        request.writeHead(200, {
          "Content-Type": "application/json",
          "Content-Length": 0
        });

        request.end("");
        return;
      }

      return respondJSON(request, response, 200, { titles: getBooksValues("title") });
    }

    // get book by title
    if (parsedUrl.pathname === '/api/book') {
      const title = parsedUrl.searchParams.get('title');

      if (title) {

        const bs = books.filter(b => b.title === title);

        if (bs.length > 0) {
          return respondJSON(request, response, 200, { book: bs[0] });
        }

      } else {
        return respondJSON(request, response, 400, { message: 'missing query parameter title' });
      }
    }

    // get books by filtering
    if (parsedUrl.pathname === '/api/books') {
      if (request.method === 'HEAD') {
        request.writeHead(200, {
          "Content-Type": "application/json",
          "Content-Length": 0
        });

        request.end("");
        return;
      }

      const filter = books.filter(book => {
        for (const [key, value] of parsedUrl.searchParams.entries()) {

          // If book does NOT have the property
          if (!(key in book)) {
            return false;
          }

          //check if numbber
          if (Number.isFinite(Number(value))) {

            if (book[key] !== Number(value)) {
              return false;
            }

            continue;
          }

          if (book[key] !== value) {
            return false;
          }
        }

        return true; // all query params matched
      });

      return respondJSON(request, response, 200, { books: filter });
    }

    //get all book authors
    if (parsedUrl.pathname === '/api/authors') {
      if (request.method === 'HEAD') {
        request.writeHead(200, {
          "Content-Type": "application/json",
          "Content-Length": 0
        });

        request.end("");
        return;
      }

      return respondJSON(request, response, 200, { authors: getBooksValues("author") });
    }

    //get all book data by keys
    if (parsedUrl.pathname === '/api/data') {

      const obj = {};
      var sc = 200;

      const key = parsedUrl.searchParams.get('key');

      if (key) {
        obj["values"] = getBooksValues(key);
      } else {
        obj["message"] = 'missing query parameter key';
        sc = 400;
      }

      if (request.method === 'HEAD') {
        request.writeHead(sc, {
          "Content-Type": "application/json",
          "Content-Length": 0
        });

        request.end("");
        return;
      }

      return respondJSON(request, response, sc, obj);
    }
  }

  // POST 1) POST /api/books => 201 or 400
  if (request.method === 'POST' && parsedUrl.pathname === '/api/books') {
    return parseBody(request, response, addBook);
  }

  // POST 2) POST /api/deletebook => 201 or 204
  if (request.method === 'POST' && parsedUrl.pathname === '/api/deletebook') {
    return parseBody(request, response, deleteBook);
  }

  // Non-existent route 404
  return respondJSON(request, response, 404, { message: '404 Not Found' });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});