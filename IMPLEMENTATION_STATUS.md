# وضعیت پیاده‌سازی

**آخرین به‌روزرسانی:** 2026-12-22
**فاز جاری:** کد متن‌باز منتشر شده؛ استقرار ایستای عمومی در Cloudflare Pages منتظر تأیید حساب مقصد است.
**وضعیت:** مخزن [`amin3054/forex`](https://github.com/amin3054/forex) عمومی و MIT-licensed است؛ `main` شامل commit `254f9da` است و checkpoint ثبت شده. رابط Cloudflare Pages هنوز deploy نشده و URL زنده تأیید نشده است.

## آنچه آماده است

پروژهٔ pnpm شامل React/TypeScript/Vite/Tailwind، رابط فارسی RTL با routeهای اصلی داشبورد، و stateهای خالی/آفلاین/پیکربندی‌نشده است. تغییرهای انتشار استاتیک، نمایش عمومی‌تر وضعیت API، غیرفعال‌ماندن ورود مدیر تا اتصال واقعی و SPA fallback افزوده شده‌اند. درخواست `/api/*` در میزبان ایستا برای پاسخ صریح `API_NOT_DEPLOYED` آماده شده و هیچ خبر، قیمت یا رویداد نمونه‌ای تولید نمی‌کند.

README فارسی، مجوز MIT، دستورالعمل سهمیهٔ Pages Free با منابع رسمی، و `app.config.ts` همراه با تصویر PNG پروژه‌ای اضافه شده‌اند. پیکربندی محلی Worker صریحاً `APP_ENV=local`، `LOCAL_READ_ONLY_PREVIEW=true`، `INGEST_ENABLED=false` و `AI_ENABLED=false` دارد.

## اعتبارسنجی انجام‌شده در این نوبت

| بخش | نتیجهٔ واقعی |
|---|---|
| TypeScript | `pnpm check` — typecheck تمام workspaceهای مربوطه موفق |
| Relay | ۷ آزمون Node موفق |
| API | ۱۱ آزمون Vitest موفق |
| Web | ۲ آزمون Vitest موفق |
| Worker | Wrangler `--dry-run` موفق؛ deploy انجام نشد و bindingها local هستند |
| رابط | Vite production build موفق؛ خروجی `apps/web/dist` ساخته شد |
| Webdev | static build contract با نصب frozen-lockfile و خروجی `apps/web/dist` ثبت شد؛ `auto_publish=false` باقی ماند |
| نمایش | Preview فارسی RTL در desktop (1280×800) و mobile (390×844) بصری بررسی شد |
| Git diff | فاصلهٔ انتهایی در `requirements.md` اصلاح شد؛ `git diff --check` پس از اصلاح موفق شد |

تست‌های فوق تست محلی هستند، نه اثبات اتصال به feed/API واقعی یا production. بررسی HTTP در Cloudflare Pages، deep-link روی میزبان واقعی و پاسخ زندهٔ `/api/*` تا زمان deploy انجام نشده است.

## محدودیت‌ها و موارد مسدود

Cloudflare Pages هنوز منتشر نشده است. اتصال API مجاز Cloudflare احراز شده، اما برچسب حساب قابل‌دسترسی با مالکیت مورد انتظار پروژه تطابق روشنی ندارد؛ فهرست/ساخت پروژه یا deploy انجام نشده تا حساب مقصد تأیید شود. پس از رفع این ابهام فقط Direct Upload فایل استاتیک و تست URL واقعی انجام شود. این روش برای جلوگیری از auto-deploy روی push انتخاب شده و به Git Integration قابل تبدیل نیست.

کد و مجوز MIT اکنون در GitHub عمومی‌اند؛ checkpoint ذخیره شده است اما این رویداد Pages را منتشر نمی‌کند. Pushهای بعدی به‌تنهایی باعث استقرار Pages نمی‌شوند.

API/Worker، ورود مدیر، feedهای دارای مجوز، تقویم زنده، Workers AI، MT5، R2 و backup هفت‌نسخه‌ای هنوز فعال یا آزموده نشده‌اند. D1 تولیدی، migration راه‌دور، ingest زنده، ایمیل و عملیات معاملاتی انجام نشده‌اند. آزمون واقعی Windows/MT5/MetaEditor و restore staging انجام نشده است.

## مرز ادامهٔ کار

انتشار رایگان فعلی فقط فایل‌های ایستای رابط است. هیچ secret در Git یا bundle نباید وارد شود؛ backend و دادهٔ production تا بررسی و پیکربندی مستقل خاموش می‌مانند. جزئیات سهمیه و روش انتشار در `docs/architecture/PAGES_FREE_TIER.md` ثبت شده است.
