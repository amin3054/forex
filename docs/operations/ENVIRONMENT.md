# آماده‌سازی محیط توسعه

**محیط بررسی‌شده:** Manus Sandbox، Linux، مسیر `/home/ubuntu/forex-intelligence-cockpit`  
**ابزارهای موجود:** Node.js `v22.23.4`، npm `10.9.9`، pnpm `11.25.0`، Git `2.43.0`.

در این فاز ساختار pnpm workspace، نسخهٔ Node و ignoreهای اسرار تنظیم شده‌اند. هیچ dependency اپلیکیشن، Wrangler، migration runner یا credential نصب/تنظیم نشده است؛ workspace هنوز برنامهٔ قابل اجرا ندارد. این عمدی است تا فاز اول روی specification باقی بماند.

## شروع توسعه در فاز بعد

1. از مسیر root، `pnpm install` پس از افزودن packageهای workspace اجرا شود.
2. React/Vite/Tailwind و Hono/Wrangler در workspaceهای مستقل نصب شوند.
3. migration فقط با `wrangler d1 migrations apply --local` روی پایگاه محلی آغاز شود.
4. برای Cloudflare، `wrangler login` یا token دارای کمترین scope فقط پس از تأیید اتصال حساب اجرا شود؛ credential در فایل پروژه ذخیره نشود.
5. `--remote`، deploy یا cron فعال‌سازی تا ایجاد و بازبینی Staging ممنوع بماند.

## پوشه‌ها

`apps/web` برای رابط؛ `apps/api` برای Hono Worker و migration؛ `apps/relay` برای Node.js روی Windows؛ `apps/mt5/Experts` برای EA؛ `packages/contracts` برای typeها و schemaهای مشترک؛ `infra/cloudflare` برای تعریف منابع؛ `tests/contracts` برای آزمون قرارداد؛ `docs/` برای اسناد؛ `.github/workflows` برای backup و CI پس از بازبینی امنیتی.
