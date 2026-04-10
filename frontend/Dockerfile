# Build stage
FROM node:20-alpine AS builder
WORKDIR /app

# ✅ FIX 1: Declare the build arg so Vite can embed it at build time
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production stage – serve with nginx
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html

# ✅ FIX 2: nginx config with /api proxy → backend container + SPA fallback
RUN printf 'server {\n\
    listen 80;\n\
    root /usr/share/nginx/html;\n\
    index index.html;\n\
    \n\
    # Proxy all /api/* calls to the FastAPI backend service\n\
    location /api/ {\n\
    proxy_pass http://backend:8000/;\n\
    proxy_set_header Host $host;\n\
    proxy_set_header X-Real-IP $remote_addr;\n\
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n\
    proxy_read_timeout 120s;\n\
    }\n\
    \n\
    # React Router SPA fallback\n\
    location / {\n\
    try_files $uri $uri/ /index.html;\n\
    }\n\
    }\n' > /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
