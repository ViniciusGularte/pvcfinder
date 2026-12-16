FROM node:24-alpine
WORKDIR /game/village-server
COPY village-server/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY village-server/*.js village-server/*.cjs ./
COPY village/ ../village/
USER node
EXPOSE 3000
CMD ["node","server.cjs"]
