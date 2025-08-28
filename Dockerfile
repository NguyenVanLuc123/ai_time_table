# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Cài pnpm
RUN npm install -g pnpm

# Cài dependencies
RUN pnpm install

# Copy toàn bộ source code (bao gồm cả prisma schema)
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build ứng dụng
RUN pnpm build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Cài pnpm
RUN npm install -g pnpm

# Xóa prepare script để không gọi husky trong production
RUN sed -i '/"prepare"/d' package.json

# Cài production dependencies
RUN pnpm install --prod

# Copy các file cần thiết từ builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules ./node_modules

# Copy script entrypoint chạy migrate trước khi start app
COPY entrypoint.sh .

# Cấp quyền thực thi cho entrypoint
RUN chmod +x entrypoint.sh

EXPOSE 3000

# Chạy script entrypoint thay cho start trực tiếp
CMD ["./entrypoint.sh"]
