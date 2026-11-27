const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT_DIR = __dirname;
const PRODUCTS_URL = "https://kolzsticks.github.io/Free-Ecommerce-Products-Api/main/products.json";

// Load .env manually so zero external dependencies are required
function loadEnv() {
    const envPath = path.join(ROOT_DIR, ".env");
    if (!fs.existsSync(envPath)) return;
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
        }
        if (!(key in process.env)) {
            process.env[key] = val;
        }
    }
}

loadEnv();

const PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon"
};

let cachedCatalogue = null;
let catalogueFetchedAt = 0;
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes

async function getCatalogue(clientCatalogue) {
    if (cachedCatalogue && Date.now() - catalogueFetchedAt < CACHE_TTL_MS) {
        return cachedCatalogue;
    }
    try {
        const res = await fetch(PRODUCTS_URL);
        if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
                cachedCatalogue = data;
                catalogueFetchedAt = Date.now();
                return cachedCatalogue;
            }
        }
    } catch (err) {
        console.warn("Could not fetch remote products.json from server:", err.message);
    }
    if (Array.isArray(clientCatalogue) && clientCatalogue.length > 0) {
        return clientCatalogue;
    }
    return [];
}

function isPlaceholderKey(key) {
    if (!key) return true;
    const lower = key.toLowerCase();
    return (
        lower.includes("your_") ||
        lower.includes("placeholder") ||
        lower.includes("example") ||
        lower.length < 12
    );
}

function buildSystemPrompt(catalogue, currentProductId) {
    const compactProducts = catalogue.map((p) => ({
        id: String(p.id),
        name: p.name,
        category: p.category,
        priceRs: Number((p.priceCents / 10).toFixed(2)),
        rating: p.rating?.stars ?? null,
        keywords: Array.isArray(p.keywords) ? p.keywords.slice(0, 6) : []
    }));

    const currentProduct = currentProductId
        ? compactProducts.find((p) => p.id === String(currentProductId))
        : null;

    return [
        "You are the OSZA Shopping Assistant, a friendly, concise, and helpful e-commerce shopping advisor for OSZA.",
        "Prices on OSZA are displayed in Indian Rupees (Rs. / ₹). Always quote prices in Rs. or ₹ matching `priceRs` exactly.",
        "CRITICAL RULE: Only recommend products that exist in the provided OSZA catalogue below. NEVER invent products, IDs, or prices.",
        currentProduct
            ? `The customer is currently viewing this product: ${JSON.stringify(currentProduct)}.`
            : "",
        "Respond ONLY with valid JSON matching this schema:",
        '{ "reply": "Helpful conversational response in 1-4 sentences.", "recommendedIds": ["id1", "id2"] }',
        "Include up to 4 most relevant product IDs in `recommendedIds` when recommending items (or [] if none apply).",
        "OSZA Product Catalogue:",
        JSON.stringify(compactProducts)
    ]
        .filter(Boolean)
        .join("\n");
}

function parseAIJson(text) {
    if (!text) return { reply: "I'm sorry, I couldn't generate a response.", recommendedIds: [] };
    const cleaned = text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "").trim();
    try {
        const parsed = JSON.parse(cleaned);
        return {
            reply: typeof parsed.reply === "string" ? parsed.reply : String(text),
            recommendedIds: Array.isArray(parsed.recommendedIds) ? parsed.recommendedIds.map(String) : []
        };
    } catch {
        return { reply: text, recommendedIds: [] };
    }
}

async function callGemini({ message, history, systemPrompt, apiKey }) {
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const contents = [];
    if (Array.isArray(history)) {
        for (const item of history.slice(-8)) {
            if (!item || !item.content) continue;
            contents.push({
                role: item.role === "assistant" ? "model" : "user",
                parts: [{ text: String(item.content) }]
            });
        }
    }
    contents.push({ role: "user", parts: [{ text: message }] });

    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
                temperature: 0.4,
                responseMimeType: "application/json"
            }
        })
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 200)}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return parseAIJson(rawText);
}

async function callOpenAI({ message, history, systemPrompt, apiKey }) {
    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    const messages = [{ role: "system", content: systemPrompt }];

    if (Array.isArray(history)) {
        for (const item of history.slice(-8)) {
            if (!item || !item.content) continue;
            messages.push({
                role: item.role === "assistant" ? "assistant" : "user",
                content: String(item.content)
            });
        }
    }
    messages.push({ role: "user", content: message });

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model,
            temperature: 0.4,
            response_format: { type: "json_object" },
            messages
        })
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`OpenAI API error (${response.status}): ${errText.slice(0, 200)}`);
    }

    const data = await response.json();
    const rawText = data?.choices?.[0]?.message?.content || "";
    return parseAIJson(rawText);
}

function sendJson(res, statusCode, payload) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end(JSON.stringify(payload));
}

function readRequestBody(req, maxBytes = 1024 * 1024) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on("data", (chunk) => {
            size += chunk.length;
            if (size > maxBytes) {
                reject(new Error("Payload too large"));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        req.on("error", reject);
    });
}

async function handleChat(req, res) {
    try {
        const raw = await readRequestBody(req);
        const body = raw ? JSON.parse(raw) : {};
        const message = typeof body.message === "string" ? body.message.trim() : "";

        if (!message) {
            return sendJson(res, 400, { error: "INVALID_REQUEST", message: "Message cannot be empty." });
        }

        const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
        const geminiKey = process.env.GEMINI_API_KEY;
        const openaiKey = process.env.OPENAI_API_KEY;

        const useGemini = provider === "gemini" && !isPlaceholderKey(geminiKey);
        const useOpenAI =
            (provider === "openai" && !isPlaceholderKey(openaiKey)) ||
            (!useGemini && !isPlaceholderKey(openaiKey));

        if (!useGemini && !useOpenAI) {
            return sendJson(res, 503, {
                error: "AI_NOT_CONFIGURED",
                message:
                    "Live AI responses require a valid GEMINI_API_KEY or OPENAI_API_KEY in your server .env file."
            });
        }

        const catalogue = await getCatalogue(body.catalogue);
        if (!catalogue.length) {
            return sendJson(res, 502, {
                error: "CATALOGUE_UNAVAILABLE",
                message: "Unable to load the OSZA product catalogue right now."
            });
        }

        const systemPrompt = buildSystemPrompt(catalogue, body.currentProductId);
        const result = useGemini
            ? await callGemini({ message, history: body.history, systemPrompt, apiKey: geminiKey })
            : await callOpenAI({ message, history: body.history, systemPrompt, apiKey: openaiKey });

        const validIds = new Set(catalogue.map((p) => String(p.id)));
        const safeIds = result.recommendedIds.filter((id) => validIds.has(String(id)));

        return sendJson(res, 200, {
            reply: result.reply,
            recommendedIds: safeIds
        });
    } catch (err) {
        console.error("Chat API error:", err);
        return sendJson(res, 500, {
            error: "AI_SERVICE_ERROR",
            message: "Something went wrong while contacting the AI assistant. Please try again."
        });
    }
}

function serveStatic(req, res) {
    const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
    let reqPath = decodeURIComponent(reqUrl.pathname);
    if (reqPath === "/") reqPath = "/index.html";

    const safePath = path.normalize(path.join(ROOT_DIR, reqPath));
    if (!safePath.startsWith(ROOT_DIR)) {
        res.writeHead(403);
        return res.end("Forbidden");
    }

    // Never serve .env files
    if (path.basename(safePath).startsWith(".env")) {
        res.writeHead(403);
        return res.end("Forbidden");
    }

    fs.stat(safePath, (err, stats) => {
        if (err || !stats.isFile()) {
            res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            return res.end("404 Not Found");
        }
        const ext = path.extname(safePath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
        fs.createReadStream(safePath).pipe(res);
    });
}

const server = http.createServer((req, res) => {
    if (req.method === "OPTIONS") {
        res.writeHead(204, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type"
        });
        return res.end();
    }

    if (req.url === "/api/health" && req.method === "GET") {
        const geminiConfigured = !isPlaceholderKey(process.env.GEMINI_API_KEY);
        const openaiConfigured = !isPlaceholderKey(process.env.OPENAI_API_KEY);
        return sendJson(res, 200, {
            ok: true,
            aiConfigured: geminiConfigured || openaiConfigured
        });
    }

    if (req.url === "/api/chat" && req.method === "POST") {
        return handleChat(req, res);
    }

    return serveStatic(req, res);
});

server.listen(PORT, () => {
    console.log(`OSZA server running at http://localhost:${PORT}`);
});
