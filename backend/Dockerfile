# --- Stage 1: Development ---
# We use the alpine version for a smaller, more secure footprint
FROM node:24-alpine As development

# Set the working directory inside the container
WORKDIR /usr/src/app

# Copy package files to leverage Docker layer caching
COPY package*.json ./

# Install ALL dependencies (including devDependencies needed for Nest CLI)
RUN npm install

# Copy the rest of the rest of the application code
COPY . .

# Copy the TypeScript code into JavaScript
RUN NODE_OPTIONS="--max-old-space-size=1536" npm run build

# --- Stage 2: Production ---
FROM node:24-alpine As production

ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /usr/src/app

COPY --chown=node:node package*.json ./

# Install ONLY production dependencies and clear npm cache
RUN npm ci --omit=dev && npm cache clean --force

# Copy compiled output and runtime assets (e.g. Aadhaar public cert)
COPY --from=development --chown=node:node /usr/src/app/dist ./dist
COPY --from=development --chown=node:node /usr/src/app/assets ./assets

# Run as non-root user
USER node

# Start the application
CMD ["node", "dist/main"]