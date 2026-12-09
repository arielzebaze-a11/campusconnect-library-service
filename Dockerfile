FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
COPY prisma ./prisma/

RUN npm install
RUN npx prisma generate

COPY . .
RUN npm run build

EXPOSE 8009

CMD ["sh", "-c", "npx prisma db push --accept-data-loss && npm run start:prod"]
