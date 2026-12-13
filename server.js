"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { searchJobs } = require("./src/search");
const { getRemoteJobs } = require("./src/remotive");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const STATIC_FILES = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]]
]);

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(payload));
}

function sendStatic(response, fileName, contentType) {
  fs.readFile(path.join(PUBLIC_DIR, fileName), (error, contents) => {
    if (error) {
      sendJson(response, 500, { error: "The app files could not be loaded." });
      return;
    }

    response.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
    });
    response.end(contents);
  });
}

const server = http.createServer(async (request, response) => {
  const requestUrl = new URL(request.url, "http://localhost");

  if (request.method === "GET" && requestUrl.pathname === "/api/jobs") {
    const query = (requestUrl.searchParams.get("q") || "").slice(0, 300);
    const skills = (requestUrl.searchParams.get("skills") || "").slice(0, 300);
    const location = (requestUrl.searchParams.get("location") || "").slice(0, 100);
    const experience = (requestUrl.searchParams.get("experience") || "").slice(0, 20);

    try {
      const sourceData = await getRemoteJobs();
      const result = searchJobs(sourceData.jobs, { query, skills, location, experience });
      sendJson(response, 200, {
        ...result,
        source: "Remotive",
        sourceUrl: "https://remotive.com",
        fetchedAt: sourceData.fetchedAt,
        stale: sourceData.stale
      });
    } catch (error) {
      sendJson(response, 502, {
        error: "Job listings are temporarily unavailable. Please try again later.",
        detail: error.message
      });
    }
    return;
  }

  if (request.method === "GET" && STATIC_FILES.has(requestUrl.pathname)) {
    const [fileName, contentType] = STATIC_FILES.get(requestUrl.pathname);
    sendStatic(response, fileName, contentType);
    return;
  }

  sendJson(response, 404, { error: "Not found." });
});

server.listen(PORT, () => {
  console.log(`Job Search Chat is running at http://localhost:${PORT}`);
});
