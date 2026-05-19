# ==========================================
# Stage 1: Build
# ==========================================
FROM node:22-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install all dependencies (including devDependencies needed for build)
RUN npm ci

# Copy the rest of the application code
COPY . .

# Build the TypeScript code
# We use esbuild to bundle the application because the project uses "type": "module"
# without .js extensions in local imports, which native tsc + node would struggle with.
# This creates a clean, optimized output in the dist/ folder.
RUN npx esbuild index.ts --bundle --platform=node --format=esm --outdir=dist --packages=external

# ==========================================
# Stage 2: Production
# ==========================================
FROM node:22-alpine AS runner

# Set working directory
WORKDIR /app

# Set environment to production
ENV NODE_ENV=production

# Don't run production as root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev

# Copy built artifacts from the builder stage
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist

# Switch to non-root user
USER nodejs

# Expose the port the app runs on (Railway sets PORT dynamically, default 3000)
EXPOSE 3000

# Healthcheck to verify the container is running correctly
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:${PORT:-3000}/health || exit 1

# Start the application
CMD ["node", "dist/index.js"]
