# ─── Stage 1: Build ──────────────────────────────────────────────────
FROM node:20-slim AS builder

WORKDIR /app

COPY package*.json ./

RUN npm install --omit=dev

# ─── Stage 2: Production ─────────────────────────────────────────────
FROM node:20-slim

# Install latest Chromium and required dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    fonts-liberation \
    fonts-noto-color-emoji \
    fonts-noto-cjk \
    fonts-freefont-ttf \
    libxss1 \
    dbus \
    && rm -rf /var/lib/apt/lists/*

# Tell Puppeteer to use the installed Chromium instead of downloading its own
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

# Create app directory
WORKDIR /app

# Copy node_modules from builder
COPY --from=builder /app/node_modules ./node_modules

# Copy application source
COPY . .

# Create a non-root user for security
RUN groupadd -r pdfuser && useradd -r -g pdfuser -G audio,video pdfuser \
    && mkdir -p /home/pdfuser/Downloads \
    && chown -R pdfuser:pdfuser /home/pdfuser \
    && chown -R pdfuser:pdfuser /app

USER pdfuser

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD node -e "const http = require('http'); const req = http.get('http://localhost:3000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1); }); req.on('error', () => process.exit(1));"

CMD ["node", "src/index.js"]
