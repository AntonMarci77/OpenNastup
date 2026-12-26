FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY tools/stiahni.js tools/
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production PORT=4173 PROXY=ano
USER node
EXPOSE 4173
CMD ["node", "bin/start.js"]
