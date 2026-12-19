FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY server.mjs match.mjs engine.mjs database.rules.json ./
COPY index.html play.html game.min.js game.min.css install.js manifest.webmanifest privacy.html sw.js ./
COPY a/ ./a/
USER node
CMD ["node", "server.mjs"]
