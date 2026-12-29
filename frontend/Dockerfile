# Start from a small Linux image that already has Node.js.
FROM node:22-slim

WORKDIR /app

# Install packages before copying the code, so Docker can reuse this step
# when only the code has changed.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Next.js writes this address into the pages during the build.
ARG NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
