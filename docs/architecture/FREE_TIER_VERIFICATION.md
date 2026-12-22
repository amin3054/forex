# تأیید ظرفیت رایگان و محدودیت‌های سرویس

**تاریخ بررسی:** 2026-12-22  
**مبنای منبع:** مستندات رسمی Cloudflare و GitHub. این ارقام ظرفیت پلن عمومی‌اند؛ سهمیهٔ واقعی حساب، منطقه و تغییر سیاست باید پیش از deployment دوباره بررسی شود. در این فاز هیچ binding یا resource واقعی ساخته نشده است.

## Cloudflare

| سرویس | محدودیت رایگان تأییدشده | نتیجه برای پروژه |
|---|---|---|
| Workers Free | ۱۰۰٬۰۰۰ درخواست در روز؛ ۱۰ ms CPU برای HTTP و Cron؛ حافظهٔ ۱۲۸ MB؛ ۵۰ subrequest به‌ازای invocation؛ حداکثر ۶ اتصال خروجی هم‌زمان؛ ۵ Cron Trigger برای هر حساب | API و collector باید سبک و chunked باشند. Pages Functions نیز از سهمیهٔ درخواست و CPU Workers استفاده می‌کند. محیط‌ها در حساب مشترک سهمیه مصرف می‌کنند. [1] [2] |
| Cloudflare Pages | ۵۰۰ build در ماه، یک build هم‌زمان، نگهداری deployment سی‌روزه، ۲۰٬۰۰۰ فایل در Free، سقف ۲۵ MiB برای فایل؛ درخواست Function جزو quota Workers است. پروژهٔ Pages با نام آزاد به‌صورت `<project>.pages.dev` ارائه می‌شود؛ اگر نام گرفته باشد پسوند تصادفی اضافه می‌شود. | رابط React/Vite روی زیردامنهٔ Pages میزبانی می‌شود. buildهای branch باید زیر ۵۰۰ در ماه بمانند. Cloudflare در مستند فعلی، Workers Static Assets را برای سایت‌های ایستا و full-stack جدید پیشنهاد می‌کند؛ این پروژه به تصمیم ثابت کاربر وفادار می‌ماند و Pages را برای رابط ایستا، Worker جدا را برای API استفاده می‌کند. [3] [13] |
| D1 Free | ۵ میلیون row read/day، ۱۰۰٬۰۰۰ row write/day، ۵ GB فضای کل حساب، حداکثر ۱۰ DB، ۵۰۰ MB برای هر DB، Time Travel هفت‌روزه و ۵۰ query در هر Worker invocation | ۱۲ دارایی × نمونهٔ ۵ثانیه‌ای = ۲۰۷٬۳۶۰ ردیف خام روزانه و بنابراین ناممکن برای D1. نگهداری کندل یک‌دقیقه‌ای به‌جای آن حدود ۱۷٬۲۸۰ ردیف/روز پیش از هزینهٔ شاخص می‌سازد و باید با load test تأیید شود. [4] [5] |
| R2 Standard | ماهانه ۱۰ GB-month ذخیره، ۱ میلیون Class A، ۱۰ میلیون Class B و بدون هزینهٔ egress؛ Free tier شامل Infrequent Access نمی‌شود | bucket خصوصی Standard برای هفت نسخهٔ رمز‌شده در نظر گرفته می‌شود. هزینهٔ ذخیره و عملیات باید سقف‌گذاری شود؛ افزایش مصرف نباید به صورتحساب واگذار شود. [6] |
| Workers AI | ۱۰٬۰۰۰ Neuron در روز بدون هزینه؛ بیش از آن نیاز به Workers Paid دارد؛ عبور از حد رایگان، درخواست‌های بعدی را رد می‌کند. برخی مدل‌های فهرست‌شده نیازمند روش پرداخت‌اند. [7] | `@cf/zai-org/glm-4.7-flash` نامزد فنی بررسی است: صفحهٔ مدل چندزبانگی (۱۰۰+ زبان) و نرخ ۵٬۵۰۰ Neuron ورودی و ۳۶٬۴۰۰ Neuron خروجی به‌ازای هر یک میلیون token را درج می‌کند. در فهرست فعلی مدل‌های نیازمند روش پرداخت، صراحتاً به‌عنوان مدلِ نیازمند پرداخت علامت نخورده؛ بااین‌حال دسترسی واقعی حساب، کیفیت فارسی و هزینهٔ promptهای این محصول آزموده نشده است. تا آزمون کیفیت/سهمیه و راه‌اندازی quota guard، AI خاموش می‌ماند؛ پس از exhaustion یا خطا inference متوقف می‌شود، نه ingest خبر. [7] [14] |
| Cron Triggers | Cron بر مبنای UTC اجرا می‌شود؛ پلن Free پنج Trigger برای هر حساب دارد؛ Worker Free برای هر Cron حداکثر ۱۰ ms CPU دارد. | یک Worker زمان‌بندی‌شده با یک Trigger دقیقه‌ای و dispatcher داخلی برای poll، تقویم و cleanup انتخاب می‌شود. عملیات سنگین باید خرد شود. [2] [8] |
| Durable Objects SQLite | برای Free در دسترس؛ ۱۰۰٬۰۰۰ request/day، ۱۳٬۰۰۰ GB-s/day، ۵ میلیون row read/day، ۱۰۰٬۰۰۰ row write/day و ۵ GB storage کلی در جدول نرخ‌های Free | فقط وضعیت قیمت گذرا در حافظه و WebSocket fan-out استفاده می‌شود؛ ذخیرهٔ دائمی quote در DO هم row-write quota دارد و برای quoteهای پنج‌ثانیه‌ای کنار گذاشته می‌شود. [9] |
| Cloudflare Email Service | binding ارسال در Worker با `EMAIL.send(...)` در دسترس است. Workers Free ارسال را فقط به مقصدهایی که در همان حساب تأیید شده‌اند محدود می‌کند؛ ارسال به مقصدهای دیگر نیازمند Workers Paid است. [10] [15] | OTP فقط پس از تأیید مقصد ایمیل مدیر و تنظیم binding عملیاتی می‌شود. در غیر این صورت TOTP طبق سیاست fallback یا توقف Production لازم است؛ این workspace هیچ binding یا مقصد تأییدشده‌ای ندارد. [10] [15] |

## GitHub Actions برای خروجی روزانه

مستند GitHub می‌گوید runner استاندارد GitHub-hosted در مخزن عمومی رایگان است. Artifact/cache در این طرح محل پشتیبان نیست؛ فایل رمز‌شده مستقیماً به R2 خصوصی انتقال می‌یابد. Workflow باید روی branch محافظت‌شده باشد، از Action شخص ثالث غیرضروری استفاده نکند و token محدود Cloudflare فقط در GitHub Secrets ذخیره شود. [11]

Cloudflare D1 Export API دارای مسیر رسمی export و URL امضاشدهٔ دانلود است؛ مستند API هشدار می‌دهد حین export ممکن است D1 برای queryها در دسترس نباشد. بنابراین export روزانه روی Production هنوز «آزموده و تضمین‌شده» نیست. در فاز پیاده‌سازی ابتدا باید اثر آن روی D1، زمان export، رمزگذاری، سقف R2، import به Staging و آزمون بازیابی بررسی شود. تا پیش از آن، این طرح معماری است، نه ادعای backup فعال. [12]

## انطباق نرخ و retention

هفت نسخهٔ کامل با پایگاه ۵۰۰ MB در صورت اندازهٔ dump مشابه ۳٫۵ GB خام می‌شوند؛ اندازهٔ واقعی SQL export ممکن است متفاوت باشد. پس از فشرده‌سازی و رمزنگاری باید مجموع نسخه‌ها زیر ۱۰ GB-month R2 و بودجهٔ عملیاتی بماند. Backup job قبل از export و upload، فضای تخمینی را کنترل می‌کند و اگر از سقف امن عبور کند، fail-closed می‌شود و هشدار می‌دهد.

D1 Time Travel رایگان هفت روز است، اما جایگزین آزمون بازیابی ماهانه یا آرشیو مستقل هفت‌نسخه‌ای نیست. retention خبر و دادهٔ مالی نیازمند `DELETE` chunked و پایش row writes است. جدول market 90روزه با کندل یک‌دقیقه‌ای باید حجم واقعی آن را قبل از روشن‌کردن Producer ثابت کند.

## تأییدهای باقی‌مانده

- حساب هدف و free-plan واقعی، ایجاد resource، تأیید مقصد ایمیل و subdomain هنوز به حساب متصل نشده‌اند.
- دسترسی feed/API و مجازبودن cadence برای هر یک از منابع نام‌برده به‌صورت موردی هنوز اثبات نشده است.
- پایایی ۵ثانیه‌ای Relay به روشن‌بودن Windows و اتصال MT5 وابسته است.
- ثبت‌نام حساب، الزام کارت بانکی و فعال‌سازی هر feature در حساب مالک از این workspace قابل تأیید نبوده است؛ پیش از آن نباید پرداخت یا ارتقای خودکار فعال شود.
- سهمیه‌ها و قابلیت‌های رایگان ممکن است تغییر کنند؛ پیش از هر deployment و دست‌کم ماهانه باید صفحه‌های مرجع بازبینی شوند.

## منابع رسمی

[1]: https://developers.cloudflare.com/workers/platform/pricing/ "Workers pricing"
[2]: https://developers.cloudflare.com/workers/platform/limits/ "Workers limits"
[3]: https://developers.cloudflare.com/pages/platform/limits/ "Pages limits"
[4]: https://developers.cloudflare.com/d1/platform/pricing/ "D1 pricing"
[5]: https://developers.cloudflare.com/d1/platform/limits/ "D1 limits"
[6]: https://developers.cloudflare.com/r2/pricing/ "R2 pricing"
[7]: https://developers.cloudflare.com/workers-ai/platform/pricing/ "Workers AI pricing"
[8]: https://developers.cloudflare.com/workers/configuration/cron-triggers/ "Cron Triggers"
[9]: https://developers.cloudflare.com/durable-objects/platform/pricing/ "Durable Objects pricing"
[10]: https://developers.cloudflare.com/email-service/platform/pricing/ "Cloudflare Email Service pricing"
[11]: https://docs.github.com/en/billing/managing-billing-for-github-actions/about-billing-for-github-actions "GitHub Actions billing"
[12]: https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/export/ "Export D1 database as SQL"
[13]: https://developers.cloudflare.com/pages/get-started/direct-upload/ "Cloudflare Pages Direct Upload"
[14]: https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/ "Workers AI GLM-4.7-Flash model"
[15]: https://developers.cloudflare.com/email-service/api/send-emails/workers-api/ "Cloudflare Email Service Workers API"
