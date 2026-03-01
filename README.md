# 📄 PDF Engine — Docker + Puppeteer + Express

A high-volume, production-ready PDF generation service built with **Express**, **Puppeteer Cluster**, and **Docker**.

## ✨ Features

- **GET & POST endpoints** for PDF generation
- **URL-based** or **raw HTML** PDF generation
- **Puppeteer Cluster** for high-volume concurrent requests
- **API key authentication** (env-based, supports multiple keys)
- **Rate limiting** out of the box
- **Docker** optimized with multi-stage build
- **Non-root** container for security
- **Health check** endpoint
- **Configurable defaults** for page size, margins, orientation, delay

---

## 🚀 Quick Start

### 🚀 Quick Start (Production)

```bash
# 1. Configure your API keys
cp .env.example .env
# Edit .env and set your API_KEYS

# 2. Build & run
docker compose up -d --build

# 3. Test it (Linux/Bash)
curl -H "x-api-key: dev-api-key-12345" \
  "http://localhost:3000/api/pdf/generate?url=https://example.com" -o test.pdf

# 3. Test it (Windows PowerShell)
curl.exe -H "x-api-key: dev-api-key-12345" `
  "http://localhost:3000/api/pdf/generate?url=https://example.com" -o test.pdf
```

### 🛠️ Development

```bash
npm install
npm run dev
```

---

## 🔑 Authentication

Set one or more API keys in your `.env` file:

```env
API_KEYS=key-one,key-two,key-three
```

Pass the key via **header** (recommended) or **query parameter**:

```bash
# Bash
curl -H "x-api-key: dev-api-key-12345" "http://localhost:3000/api/pdf/generate?url=..."

# PowerShell
curl.exe -H "x-api-key: dev-api-key-12345" "http://localhost:3000/api/pdf/generate?url=..."
```

> ⚠️ If `API_KEYS` is empty or not set, authentication is **disabled**. The default dev key is `dev-api-key-12345`.

---

## 📡 API Endpoints

### Health Check

```
GET /api/health
```

No authentication required. Returns server status and uptime.

---

### GET `/api/pdf/generate`

Generate a PDF from a **public URL** using query parameters.

| Parameter     | Type   | Required | Default              | Description                                    |
|---------------|--------|----------|----------------------|------------------------------------------------|
| `url`         | string | ✅       | —                    | Public URL to render as PDF                    |
| `filename`    | string | ❌       | `PDF_<timestamp>`    | Output filename (`.pdf` added if missing)      |
| `delay`       | number | ❌       | `0`                  | Delay in ms after page load (for JS execution) |
| `format`      | string | ❌       | `A4`                 | Page size: A0–A6, Letter, Legal, Tabloid, Ledger |
| `page_size`   | string | ❌       | `A4`                 | Alias for `format`                             |
| `orientation` | string | ❌       | `portrait`           | `portrait` or `landscape`                      |
| `margin`      | string | ❌       | `0`                  | Uniform margin (e.g., `10mm`, `1in`)           |
| `wait_until`  | string | ❌       | `networkidle0`       | Puppeteer waitUntil event                      |

#### Example (Bash)
```bash
curl -o output.pdf -H "x-api-key: dev-api-key-12345" \
  "http://localhost:3000/api/pdf/generate?url=https://example.com&format=A4&orientation=landscape"
```

#### Example (PowerShell)
```powershell
curl.exe -o output.pdf -H "x-api-key: dev-api-key-12345" `
  "http://localhost:3000/api/pdf/generate?url=https://example.com&format=A4&orientation=landscape"
```

---

### POST `/api/pdf/generate`

Generate a PDF from a **URL** or **raw HTML** content.

#### Request Body (JSON)

| Field         | Type           | Required       | Default              | Description                                    |
|---------------|----------------|----------------|----------------------|------------------------------------------------|
| `url`         | string         | ✅ (or `html`) | —                    | Public URL to render                           |
| `html`        | string         | ✅ (or `url`)  | —                    | Raw HTML content to render                     |
| `filename`    | string         | ❌             | `PDF_<timestamp>`    | Output filename                                |
| `delay`       | number         | ❌             | `0`                  | Delay in ms after load                         |
| `format`      | string         | ❌             | `A4`                 | Page size                                      |
| `page_size`   | string         | ❌             | `A4`                 | Alias for `format`                             |
| `orientation` | string         | ❌             | `portrait`           | `portrait` or `landscape`                      |
| `margin`      | string/object  | ❌             | `0`                  | Uniform string or `{top, right, bottom, left}` |
| `wait_until`  | string         | ❌             | `networkidle0`       | Puppeteer waitUntil event                      |

#### Example — From HTML (Bash)

```bash
curl -o output.pdf -g -H "x-api-key: dev-api-key-12345" -H "Content-Type: application/json" \
  -X POST "http://localhost:3000/api/pdf/generate" \
  -d '{"html": "<h1>Hello World</h1>", "filename": "test"}'
```

#### Example — From HTML (PowerShell)

```powershell
curl.exe -o output.pdf -g -H "x-api-key: dev-api-key-12345" -H "Content-Type: application/json" `
  -X POST "http://localhost:3000/api/pdf/generate" `
  -d '{"html": "<h1>Hello World</h1>", "filename": "test"}'
```

---

## ⚙️ Configuration

All configuration is via environment variables:

| Variable                  | Default        | Description                           |
|---------------------------|----------------|---------------------------------------|
| `PORT`                    | `3000`         | Server port                           |
| `NODE_ENV`                | `development`  | Environment mode                      |
| `API_KEYS`                | —              | Comma-separated valid API keys        |
| `MAX_CONCURRENCY`         | `5`            | Max concurrent browser contexts       |
| `RATE_LIMIT_WINDOW_MS`    | `60000`        | Rate limit window (ms)                |
| `RATE_LIMIT_MAX_REQUESTS` | `100`          | Max requests per window               |
| `DEFAULT_PAGE_FORMAT`     | `A4`           | Default page format                   |
| `DEFAULT_ORIENTATION`     | `portrait`     | Default orientation                   |
| `DEFAULT_MARGIN`          | `0`            | Default margin                        |
| `DEFAULT_DELAY`           | `0`            | Default delay (ms)                    |

---

## 🐳 Docker Management

### 🏗️ Building the Image
If you want to build the image manually without Docker Compose:

```bash
# Build the image with a custom tag
docker build -t pdf-engine:latest .

# Verify the image exists
docker images | grep pdf-engine
```

### 🏃 Running the Container

#### Option A: Using Docker Compose (Recommended)
Docker Compose handles port mapping and **shared memory allocation** automatically.

```bash
# Build and start in detached mode
docker compose up -d --build

# View real-time logs
docker compose logs -f pdf-engine

# Stop and remove containers
docker compose down
```

#### Option B: Standalone Docker Run
If running without Compose, you **must** specify the shared memory size (`--shm-size`), or Chromium will crash on complex pages.

```bash
docker run -d \
  --name pdf-engine \
  -p 3000:3000 \
  --shm-size=1gb \
  -e API_KEYS="your-secret-key" \
  pdf-engine:latest
```

### 🛠️ Maintenance & Troubleshooting

| Action | Command |
|--------|---------|
| **Rebuild after code changes** | `docker compose up -d --build` |
| **Check container health** | `docker inspect --format='{{json .State.Health}}' pdf-engine` |
| **Shell access** | `docker exec -it pdf-engine bash` |
| **Clean up unused images** | `docker image prune -f` |

> [!IMPORTANT]
> **Memory Stability**: Chromium requires significant shared memory for high-volume rendering. Always ensure `--shm-size=1gb` (or `shm_size: '1gb'` in compose) is set. If the server returns empty PDFs or crashes, this is the most likely cause.

### 🔠 Font Support
The image comes pre-installed with the following fonts for international support:
- **Liberation Fonts**: Standard open-source alternatives to Times, Arial, etc.
- **Noto Color Emoji**: Support for emojis in PDFs.
- **Noto CJK**: Support for Chinese, Japanese, and Korean character rendering.

---

## 📊 Scaling for High Volume

Adjust `MAX_CONCURRENCY` based on your server resources:

| Server RAM | Recommended `MAX_CONCURRENCY` |
|------------|-------------------------------|
| 1 GB       | 2–3                           |
| 2 GB       | 3–5                           |
| 4 GB       | 5–10                          |
| 8 GB+      | 10–20                         |

For even higher throughput, run multiple containers behind a load balancer.

---

## 📜 License

MIT
