# Cloudflare Pages Free — بررسی انتشار ایستا

**تاریخ بررسی:** 2026-12-22. این فایل فقط سهمیه‌های انتشار ایستا را ثبت می‌کند؛ قابلیت‌های Functions/Workers جداگانه و بر اساس سهمیهٔ Worker محاسبه می‌شوند.

Cloudflare در مستندات جاری برای سایت‌های ایستای جدید، Workers Static Assets را پیشنهاد می‌کند. این پروژه Pages را حفظ می‌کند چون همین مقصد پیش‌تر برای این پروژه انتخاب و مجاز شده است؛ هیچ Worker یا API در این انتشار افزوده نمی‌شود. Direct Upload API فایل‌ها را با manifest/hash و endpointهای asset upload به deployment وصل می‌کند؛ upload مستقیم همچنان auto-deploy از Git را فعال نمی‌کند.

- درخواست‌های asset ایستا در Pages روی پلن Free رایگان و نامحدود هستند.
- سهمیهٔ build رایگان: ۵۰۰ استقرار در ماه؛ یک build هم‌زمان.
- سقف سایت Free: ۲۰٬۰۰۰ فایل؛ هر فایل حداکثر ۲۵ MiB.
- Direct Upload از رابط Dashboard فایل ZIP را می‌پذیرد (حداکثر ۱٬۰۰۰ فایل برای drag-and-drop) و پس از ساخت پروژه می‌توان نسخه‌های بعدی را نیز با upload مستقیم منتشر کرد.
- انتخاب Direct Upload قابل تبدیل به Git Integration نیست؛ این برای این انتشار عمدی است تا pushهای GitHub باعث استقرار خودکار نشوند. خود مخزن می‌تواند متن‌باز باشد.
- این release فقط فایل‌های استاتیک React را ارائه می‌دهد. چون Pages Functions/Worker API متصل نیست، مسیر `/api/*` باید خطای صریح `API_NOT_DEPLOYED` بدهد؛ هیچ خبر یا quote نمونه مجاز نیست.

منابع رسمی:

- Pricing: https://developers.cloudflare.com/pages/functions/pricing/ — static asset requests free and unlimited; Functions charged as Workers requests.
- Pages limits: https://developers.cloudflare.com/pages/platform/limits/ — 500 builds/month, 20,000 files on Free, 25 MiB/file.
- Direct Upload: https://developers.cloudflare.com/pages/get-started/direct-upload/ — ZIP upload, direct deployment, and one-way choice relative to Git integration.
- Git integration: https://developers.cloudflare.com/pages/get-started/git-integration/ — auto-deploy on repository pushes and Git-integration setup.
