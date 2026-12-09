# Frontend (React + Vite).
# deps:    dependencies only (also the base of docker-compose.dev.yml, Vite dev server).
# build:   vite build. VITE_* values are fixed here: the URLs the BROWSER uses.
# runtime: nginx serving the build (default target).
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
COPY . .
ARG VITE_URL_BACKEND=http://localhost:8181
ARG VITE_URL_SPORTS=http://localhost:3001
ARG VITE_GOOGLE_CLIENT_ID=
ARG VITE_AZURE_CLIENT_ID=
ARG VITE_GITHUB_CLIENT_ID=
ARG VITE_GITHUB_REDIRECT_URI=http://localhost:3000/oauth/github-callback.html
ENV VITE_URL_BACKEND=$VITE_URL_BACKEND     VITE_URL_SPORTS=$VITE_URL_SPORTS     VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID     VITE_AZURE_CLIENT_ID=$VITE_AZURE_CLIENT_ID     VITE_GITHUB_CLIENT_ID=$VITE_GITHUB_CLIENT_ID     VITE_GITHUB_REDIRECT_URI=$VITE_GITHUB_REDIRECT_URI
RUN npm run build

FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
