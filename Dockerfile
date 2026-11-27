# Imagen opcional: el mismo servidor de Express sirve la API y el frontend compilado.
# docker build -t finca-lotes .
# docker run -p 3000:3000 --env-file .env finca-lotes

# 1. Compilar el frontend de React
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2. Servidor con solo las dependencias de producción
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./backend/
COPY --from=frontend /app/frontend/dist ./frontend/dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:3000/api/salud || exit 1
CMD ["node", "backend/src/server.js"]
