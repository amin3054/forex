# معماری و طراحی — Forex Intelligence Cockpit

## برداشت‌های بصری و انتخاب

سه برداشت کم‌احتمال و متمایز برای این محصول: ۱) میز بازار نهادی با نشانه‌های صنعتی و رنگ جوهری (۰٫۰۶)، ۲) تحریریهٔ اقتصادی با کاغذ روشن و تایپوگرافی روزنامه‌ای (۰٫۰۴)، ۳) دیتاوایزر سایبرنئونی با خطوط درخشان و کنتراست تند (۰٫۰۳). انتخاب: میز بازار نهادی. هدف، حس ابزار تصمیم‌سازی دقیق و آرام است، نه صفحهٔ تبلیغاتی یا سیگنال‌فروشی.

## سیستم طراحی

- **جنبش طراحی:** ترمینال مالی معاصرِ متأثر از تجهیزات سنجش صنعتی، با حذف تزئینات زائد.
- **اصول:** (۱) شواهد و تازگی داده پیش از برداشت؛ (۲) تراکم کنترل‌شده با سلسله‌مراتب؛ (۳) رنگ به‌عنوان معنای وضعیت نه تزئین؛ (۴) خطا/نبود اتصال باید از خود داده متمایز و آشکار باشد.
- **فلسفهٔ رنگ:** زمینهٔ عمیق سبز-زغالی به‌جای سیاه خالص خستگی را کم می‌کند؛ سبز یشمی فقط اتصال/وضعیت سالم، کهربایی فقط رویداد/عدم قطعیت و مرجانی فقط خطر یا شکست را نشان می‌دهد. متون فرعی خاکستری-آبی‌اند. رنگ به‌تنهایی حامل معنی نیست و کنار آن برچسب/آیکون می‌آید.
- **پالت:** canvas `#0B1110`، سطوح `#111A18` و `#16211E`، خط `#26332F`، متن اصلی `#EEF3F0`، متن ثانویه `#9AA9A3`، سبز امضایی `#65D6A2`، کهربایی `#E5B45C`، مرجانی `#E37B73`. کنتراست متن و focus پیش از تحویل بررسی شود.
- **پارادایم چیدمان:** نوار ناوبری باریکِ راست، header ابزار با ساعت تهران/وضعیت اتصال، نوار زمینهٔ بازار، ستون اصلی نامتقارن برای storyهای مهم و ستون فرعی تقویم/هشدار. از صفحهٔ مرکزیِ کارت‌های هم‌اندازه پرهیز؛ فاصله و مرزهای کم‌رنگ، جدول‌های عملیاتی را از story جدا می‌کنند. در موبایل نوار ابزار جمع و ستون‌ها به یک مسیر خوانا تبدیل می‌شوند.
- **عناصر امضایی:** (۱) مارک سه‌خطی «تپش/اسکن» کنار wordmark؛ (۲) خط باریک عمودی برای severity و جهت؛ (۳) اعداد tabular با واحد و زمان صریح، بدون sparkline قیمت ساختگی.
- **فلسفهٔ تعامل:** عملیات اصلی یک کلیک و برگشت‌پذیر؛ permission اعلان صریح و دیرهنگام؛ وضعیت stale/unconfigured همیشه visible؛ تحلیل عمیق فقط با درخواست مدیر؛ هیچ اقدام بازار یا button شبیه معامله.
- **حرکت:** ورود/نمایش اولیه بدون انیمیشن تزئینی؛ hover و focus حداکثر 120ms؛ pulse صرفاً برای رخداد تازهٔ تأییدشده، نه fake live glow؛ reduced-motion رعایت شود.
- **تایپوگرافی:** Vazirmatn برای متن/رقم‌های فارسی و یک system sans fallback؛ رقم‌های tabular برای بازار؛ برای نمادهای لاتین و timestamp از monospace کم‌رنگ به‌عنوان جزئیات استفاده شود. اندازه‌های پایه ۱۲/۱۴/۱۶/۲۰/۲۸، تیترها کوتاه و پرهیز از فونت کوچک برای دادهٔ کلیدی.
- **جوهرهٔ برند:** «دیدبانی فارسیِ رویداد تا واکنش بازار، با مرز روشن بین داده و استنباط.» شخصیت: سنجیده، دقیق، کم‌ادعا.
- **لحن:** تیتر، کوتاه و قابل‌ردیابی؛ دکمه‌ها فعل مستقیم؛ microcopy دربارهٔ تازگی/منبع صریح. نمونه: «دادهٔ قیمت دریافت نشده است» و «تحلیل فقط با دادهٔ تازه اجرا می‌شود».
- **لوگوتایپ/نشان:** wordmark فارسی/لاتین کنار سه خط با طول پلکانی؛ خود نشان در SVG کوچک و monochrome کار کند، بدون سایه/گرادیان.
- **رنگ امضایی:** یشمی `#65D6A2`، فقط برای وضعیت سالم/تازه یا انتخاب فعال.
- **تصاویر:** این ابزار داشبورد داخلی است؛ تصویر تزئینی/stock استفاده نمی‌شود. نمودار فقط وقتی series معتبر موجود باشد render می‌شود.

## ساختار فنی

- Monorepo pnpm، workspace root `/home/ubuntu/forexcockpit`.
- `apps/web`: React/TypeScript/Vite/Tailwind؛ route-manifest در `public/manus-routes.json`؛ فقط UI و درخواست same-origin به `/api/v1`.
- `apps/api`: Hono Worker، schema validation، REST/SSE و ingestion/AI interface؛ Wrangler فقط local در این فاز.
- `packages/contracts`: typeهای route و schemaهای transport قابل اشتراک؛ هیچ secret در bundle.
- `apps/relay`: Node.js ESM برای Windows، HTTP local و HTTPS خروجی محدود به endpoint ثابت؛ dependency سطح پایین حداقلی.
- `apps/mt5/Experts`: EA MQL5 فقط خواندن quote و ارسال به localhost.
- `apps/api/migrations`: SQLite/D1 migration. migration دستور remote در اسکریپت‌های dev ندارد.
- `infra/cloudflare`: تعریف template/config برای بعد از account authorization؛ resource یا ID ساختگی operational در این فاز ساخته نمی‌شود.
- `tests`: contract/domain tests؛ `fixtures/` فقط در تست‌های ایزوله، نه Preview یا Production.
- `docs`: اسناد Phase 1 حفظ می‌شوند؛ این سند دامنهٔ frontend/architecture را هم ثبت می‌کند.

## مسیر داده و اجرا

- در توسعه، Vite روی پورت 3000 رابط و `/api/v1` را به Wrangler local proxy می‌کند. Hono/Workers و D1 محلی هستند. dev server فقط پس از آماده‌شدن package و route-manifest در Preview ثبت می‌شود.
- API داده را فقط از D1/adapterهای فعال و مجاز می‌خواند. نبود binding/record، خروجی empty/unconfigured است، نه نمونهٔ جعلی.
- collector و AI دو مسیر مستقل‌اند. منبع با مجوز/endpoint/rate نامعلوم اجرا نمی‌شود. مدل و quota تا verify و حساب مجاز غیرفعال است.
- Relay quotes را به Worker محلی/Cloudflare مورد تأیید می‌فرستد؛ قیمت زنده در D1 به‌صورت tick نگهداری نمی‌شود. بازار دادهٔ بیش از ۱۵ ثانیه را stale می‌کند.
- target production پس از مجوز: Cloudflare Pages برای رابط، Cloudflare Worker/Hono برای API، D1، R2 و Workers AI در free tier؛ staging/production جدا. هیچ Manus server/database جایگزین Cloudflare نیست.

## محیط و راز

`wrangler dev --local` به‌تنهایی، با D1 local؛ هیچ `--remote`, deploy, Pages publish یا resource account اجرا نمی‌شود. Cloudflare bindings, feed secret, e-mail/AI credentials در این workspace موجود نیستند. Deployment configuration فقط پس از خواندن current quotas، ورود مجاز حساب و جداکردن Stage/Production تکمیل خواهد شد. Preview پروژه صرفاً برای دیدن پوستهٔ local development است.

## تشخیص و آزمون

TS/JS/CSS/JSON/YAML diagnostics در Webdev ثبت می‌شوند. ابتدا تست‌های domain/contract با Node/Vitest اجرا، سپس migration فقط محلی اعمال و API با `/health`/route tests بررسی می‌شود. پس از آن Vite Preview با HTTP readiness check اجرا می‌شود. مرور تصویری در همین نوبت اولیه انجام نمی‌شود مگر کاربر بخواهد. آزمون Cloudflare/Windows واقعی در نبود دسترسی ادعا نمی‌شود.
