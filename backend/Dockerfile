FROM node:20-slim

WORKDIR /app

# Install production dependencies using lockfile
COPY package*.json ./
RUN npm ci --omit=dev

# Copy backend source (secrets excluded via .dockerignore)
COPY . .

EXPOSE 5000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://localhost:5000/api/v1/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["npm", "start"]
