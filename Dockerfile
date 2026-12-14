# Small official Node.js image (Node 22, Debian "slim").
FROM node:22-slim

ENV NODE_ENV=production
WORKDIR /app

# Install dependencies first, so Docker can reuse this layer when only the
# code changes. `npm ci` installs the exact versions from package-lock.json;
# --omit=dev skips nodemon.
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Run as the built-in non-root "node" user instead of root.
USER node

# The host (Render, Cloud Run) tells the app which port to use via $PORT.
CMD ["node", "server.js"]
