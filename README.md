# لایسنس‌یار

فروشگاه لایسنس هوش مصنوعی با فروشگاه RTL، بک‌اند Node.js و پنل مدیریت Next.js.

## اجرا

```bash
npm run install:all
npm run dev
```

- فروشگاه و API: http://localhost:4000
- پنل مدیریت: http://localhost:3001

ورود پنل:

- ایمیل: `admin@licenseyar.ir`
- رمز: `admin123`

## ساختار

- `index.html` فروشگاه راست‌به‌چپ
- `backend/` API با Express و SQLite
- `admin/` پنل مدیریت Next.js

## امکانات بک‌اند

- ورود مدیر با JWT
- مدیریت محصولات و پلن‌ها
- ثبت سفارش و صدور کلید لایسنس
- مشتریان، آمار داشبورد، باطل کردن لایسنس

## تست API

```bash
npm test
```
