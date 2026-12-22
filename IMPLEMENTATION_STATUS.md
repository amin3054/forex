# وضعیت پیاده‌سازی

**آخرین به‌روزرسانی:** 2026-12-22
**فاز جاری:** رابط ایستای عمومی روی Cloudflare Pages مستقر و آزموده شد.
**وضعیت:** مخزن [`amin3054/forex`](https://github.com/amin3054/forex) عمومی و دارای مجوز MIT است. داشبورد از طریق Direct Upload در محیط production منتشر شده است: [forex-intelligence-cockpit.pages.dev](https://forex-intelligence-cockpit.pages.dev). آخرین deployment تأییدشده: `6a08009a-9365-4e0d-9b67-def895baeb21`؛ Cloudflare وضعیت مرحلهٔ deploy را `success` و `uses_functions` را `false` گزارش کرده است.

## آنچه آماده و منتشر شده است

پروژهٔ pnpm شامل React/TypeScript/Vite/Tailwind و رابط فارسی RTL با routeهای اصلی داشبورد و stateهای خالی/آفلاین/پیکربندی‌نشده است. خروجی production شامل ۳۰ asset است؛ تمام hashها در Cloudflare حاضر و deployment از مسیر Pages Direct Upload ساخته شده است. `_redirects` مسیرهای برنامه را به SPA fallback می‌فرستد و مسیر `/api/*` را به فایل ایستای `api-not-configured.json` هدایت می‌کند. این فایل فقط پیام `API_NOT_DEPLOYED` می‌دهد و دادهٔ خبری، قیمت یا رویداد نمونه‌ای تولید نمی‌کند.

این انتشار فقط فایل‌های ایستا است: Pages Functions/Worker برنامه، API، Git integration، build pipeline، custom domain، متغیرهای محیطی برنامه و سرویس‌های داده‌ای فعال نشده‌اند. `uses_functions: false` از Cloudflare تأیید شده است. Direct Upload نیز به‌تنهایی روی pushهای Git استقرار خودکار ایجاد نمی‌کند.

README فارسی، مجوز MIT، دستورالعمل سهمیهٔ Pages Free با منابع رسمی، و `app.config.ts` همراه با تصویر PNG پروژه‌ای موجودند. پیکربندی محلی Worker صریحاً `APP_ENV=local`، `LOCAL_READ_ONLY_PREVIEW=true`، `INGEST_ENABLED=false` و `AI_ENABLED=false` دارد؛ در این مرحله Worker مستقر نشده است.

## اعتبارسنجی انجام‌شده

| بخش | نتیجهٔ واقعی |
|---|---|
| TypeScript و build | `pnpm build` موفق؛ typecheck وب و Vite production build موفق؛ Wrangler فقط `--dry-run` اجرا شد و deploy نشد |
| آزمون‌های محلی پیشین | Relay: ۷ آزمون Node؛ API: ۱۱ آزمون Vitest؛ Web: ۲ آزمون Vitest — همگی موفق در اجرای پیشین |
| assetهای Pages | ۳۰ از ۳۰ hash موجود؛ فایل JS نهایی با HTTP 200 و 308,075 بایت دریافت شد؛ CSS با HTTP 200 و 34,857 بایت دریافت شد |
| صفحهٔ زنده | دامنهٔ اصلی production پاسخ HTTP 200 با `text/html` و `lang="fa" dir="rtl"` داد |
| deep-link | مسیر آزمایشی `/verification/deep-link-check` پاسخ HTTP 200 داد و محتوایش با `index.html` یکسان بود |
| مسیر API غیرفعال | `/api/verification-check` با HTTP 302 به `/api-not-configured.json` می‌رود؛ درخواست دنبال‌شده HTTP 200 با `application/json` و کد `API_NOT_DEPLOYED` برمی‌گرداند |
| Cloudflare | deployment production با مرحلهٔ `deploy: success`؛ `uses_functions: false` |
| نمایش | Preview فارسی RTL در desktop (1280×800) و mobile (390×844) بصری بررسی شد |
| Git diff | `git diff --check` پس از اصلاح redirect موفق شد |

**نکتهٔ مهم دربارهٔ پاسخ API:** طبق مستندات Cloudflare Pages، rewrite ایستای `_redirects` با status code برابر 404 پشتیبانی نمی‌شود. برای اینکه API یا backend فعال نشود، رفتار واقعی ایستا به‌صورت redirect مجاز 302 به JSON صریح `API_NOT_DEPLOYED` پیاده‌سازی شده است؛ بنابراین پاسخ نهایی پس از دنبال‌کردن redirect، 200 است، نه 404. این محدودیت در انتشار ایستای فعلی باقی می‌ماند.

آزمون‌های محلی، اتصال واقعی به feed/API یا تولید دادهٔ زنده را اثبات نمی‌کنند. آزمون HTTP بالا فقط دسترس‌پذیری رابط استاتیک، assetها، SPA fallback و پیام غیرفعال‌بودن API را تأیید می‌کند.

## محدودیت‌ها و موارد انجام‌نشده

API/Worker، ورود مدیر، feedهای دارای مجوز، تقویم زنده، Workers AI، MT5، R2 و backup هفت‌نسخه‌ای هنوز فعال یا آزموده نشده‌اند. D1 تولیدی، migration راه‌دور، ingest زنده، ایمیل و عملیات معاملاتی انجام نشده‌اند. آزمون واقعی Windows/MT5/MetaEditor و restore staging انجام نشده است.

## مرز ادامهٔ کار

انتشار فعلی رایگان و فقط ایستای رابط است؛ هیچ secret در Git یا bundle وارد نشده و backend و دادهٔ production خاموش می‌مانند. هر قابلیت API، اتصال feed، دادهٔ زنده، ورود یا ذخیره‌سازی نیازمند مرحلهٔ مستقل و پیکربندی جداگانه است. جزئیات سهمیه و روش انتشار در `docs/architecture/PAGES_FREE_TIER.md` ثبت شده است.
