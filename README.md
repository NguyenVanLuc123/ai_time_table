# NestJS Project

## Mô tả

Dự án sử dụng framework [NestJS](https://nestjs.com/) với TypeScript để xây dựng ứng dụng backend hiệu quả và dễ mở rộng.

---

## Cài đặt dự án

Trước tiên, bạn cần cài đặt các package cần thiết:

```bash
pnpm install
# create prisma client and add schema 
npx prisma generate 
npx prisma db push
pnpm start:hot
