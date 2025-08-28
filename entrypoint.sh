#!/bin/sh

# Hàm kiểm tra MySQL sẵn sàng
# until nc -z -v -w30 157.90.242.16 3306
# do
#   echo "Waiting for MySQL database connection..."
#   sleep 2
# done

# echo "MySQL is up - running migrations now"
npx prisma migrate deploy

echo "Starting application..."
pnpm start:prod
