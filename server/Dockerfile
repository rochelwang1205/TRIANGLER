FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY src/lib/api/services ./src/lib/api/services
COPY src/features/recommend/utils ./src/features/recommend/utils
RUN mkdir -p server/uploads && chown node:node server/uploads
USER node
CMD ["node", "server/server.js"]
