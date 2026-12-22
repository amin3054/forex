# راه‌اندازی محلی Relay و EA برای Windows

این بسته فقط نقل‌قول‌های قیمت MT5 را **می‌خواند و ارسال می‌کند**. EA معامله نمی‌کند و هیچ chart objectای نمی‌سازد یا تغییر نمی‌دهد. اتصال Worker، بروکر و اجرای واقعی در این پیاده‌سازی تأیید نشده‌اند. تا وقتی متغیرهای لازم و endpoint مجاز Worker جداگانه پیکربندی نشده باشند، `POST /quotes` با خطای `RELAY_UNCONFIGURED` بسته می‌ماند.

## پیش‌نیاز و اجرای Relay

Node.js `22.13` تا قبل از نسخهٔ ۲۳ لازم است. یک PowerShell در پوشهٔ relay باز کنید:

```powershell
cd C:\path\to\forexcockpit\apps\relay
node --version
```

پیش از تنظیم متغیرها، relay را می‌توان برای بررسی سلامت اجرا کرد؛ quote پذیرفته یا ارسال نمی‌شود:

```powershell
node .\src\index.mjs
```

سرویس فقط روی `127.0.0.1:8765` گوش می‌دهد. برای تنظیم کامل، ابتدا فقط پس از تأیید endpoint و دسترسی Worker توسط مالک، placeholderهای `relay.config.example` را با **نام‌های متغیرهای محیطی** و مقادیر مجازِ همان محیط جایگزین کنید. فایل نمونه را مستقیماً اجرا نکنید: آن placeholder دارد، و Node built-in-only relay آن را خودکار بارگذاری نمی‌کند. برای جلسهٔ PowerShell، مقدارها را prompt کنید تا token در دستور/تاریخچه ننویسید:

```powershell
$env:RELAY_PORT = '8765'
$localSecret = Read-Host -AsSecureString 'توکن محلی EA (مقدار را در repository ذخیره نکنید)'
$env:RELAY_LOCAL_TOKEN = [System.Net.NetworkCredential]::new('', $localSecret).Password
$workerSecret = Read-Host -AsSecureString 'توکن جداگانهٔ Worker مجاز'
$env:RELAY_UPSTREAM_TOKEN = [System.Net.NetworkCredential]::new('', $workerSecret).Password
$env:RELAY_UPSTREAM_ALLOWED_HOSTS = Read-Host 'نام میزبان دقیق و تأییدشدهٔ HTTPS'
$env:RELAY_UPSTREAM_URL = "https://$($env:RELAY_UPSTREAM_ALLOWED_HOSTS)/api/v1/ingest/mt5/quotes"
$env:RELAY_STATE_FILE = '.\data\replay-state.json'
node .\src\index.mjs
```

این فرمان‌ها فقط نمونهٔ گردش کارند؛ این پروژه hostname، URL، Worker یا credential واقعی ندارد. relay میزبان را فقط وقتی می‌پذیرد که در allowlist دقیق میزبان‌ها باشد، HTTPS باشد، بدون userinfo/query/fragment باشد و مسیر دقیق `/api/v1/ingest/mt5/quotes` را داشته باشد. redirect مسدود است. credential محلی EA و credential Worker باید مستقل و حداقل ۳۲ بایت باشند؛ tokenهای کوتاه، یکسان یا دارای نویسهٔ غیرمجاز باعث fail-closed می‌شوند. برای توقف، در همان پنجره `Ctrl+C` بزنید. سرویس Windows، task، auto-start یا تنظیم پایداری ایجاد نکنید.

سلامت محلی را می‌توان با `Invoke-RestMethod http://127.0.0.1:8765/health` دید. پاسخ فقط `status` و boolean پیکربندی را می‌دهد؛ `configured: true` صرفاً وجود مقادیر قابل‌قبول را نشان می‌دهد، نه اینکه Worker، Cloudflare یا بروکر در دسترس یا تأیید شده باشد.

## نصب EA در MT5

1. فایل `apps\mt5\Experts\ForexCockpitQuoteRelay.mq5` را در پوشهٔ `MQL5\Experts` ترمینال خود کپی کنید.
2. آن را در MetaEditor کامپایل کنید؛ این پروژه به MetaEditor/MQL5 compiler دسترسی نداشته و کامپایل EA را تأیید نمی‌کند.
3. در MT5 به **Tools → Options → Expert Advisors** بروید و فقط پس از اجرای relay، `Allow WebRequest for listed URL` را برای URL دقیق محلی، پیش‌فرض `http://127.0.0.1:8765`، فعال کنید. مجوز URL در MT5 باید با پورت relay یکی باشد.
4. EA را به chart دلخواه متصل کنید. EA chart را نمی‌خواند/دست‌کاری نمی‌کند؛ timer پنج‌ثانیه‌ای فقط `SymbolInfoTick` را برای نمادهای ورودی می‌خواند.
5. در ورودی EA، `RelayId` یکتای پایدار برای relay انتخاب کنید و `LocalRelayToken` را با همان token محلیِ محیط Node مقداردهی کنید. با خالی‌بودن هرکدام، EA بی‌صدا quote نمی‌فرستد و فقط پیام پیکربندی را در Experts log می‌نویسد. ورودی EA در تنظیمات محلی ترمینال ذخیره می‌شود؛ از workstation محافظت کنید و token را در repository، screenshot یا فایل قابل‌اشتراک قرار ندهید.

### نگاشت نماد بروکر

ورودی `SymbolMap` با الگوی `نماد_قراردادی=نماد_بروکر` است؛ برای نمونه، مالک می‌تواند بر اساس نامی که بروکر خود ارائه می‌دهد `US30=US30.cash` را تنظیم کند. این فقط **الگوی نحوی** است، نه ادعای وجود نماد در بروکر. سمت چپ باید دقیقاً یکی از این ۱۲ نماد باشد: `EURUSD`, `USDJPY`, `EURJPY`, `US30`, `NAS100`, `SPX500`, `XAUUSD`, `XAGUSD`, `WTI`, `BRENT`, `DXY`, `VIX`. سمت راست نام بروکر با حروف لاتین/عدد/`.`/`_`/`-` است. EA نمادهای خارج از allowlist، نام‌های broker غيرمجاز و بیش از ۱۲ مورد را رد می‌کند. پیش از آزمون، کاربر باید mapping واقعی را از نمادهای حساب MT5 خود تعیین کند و نمادها را در Market Watch در دسترس قرار دهد؛ کد نماد را خودکار انتخاب نمی‌کند.

## قرارداد `POST /quotes`

درخواست HTTP محلی باید `Content-Type: application/json` و `Authorization: Bearer <توکن محلی مستقل>` داشته باشد. بدنه حداکثر ۳۲ KiB و شامل شیء زیر است؛ مقادیر نمونهٔ بازار درج نشده‌اند:

| فیلد | نوع/قید |
|---|---|
| `relay_id` | رشتهٔ ۱ تا ۹۶ نویسه، شناسهٔ پایدار؛ حروف/عدد/`.`/`_`/`:`/`-` |
| `sequence` | عدد صحیح امن مثبت، افزایشی برای همان relay |
| `quotes` | آرایهٔ ۱ تا ۱۲ عضو؛ هر نماد در batch یکتا |
| `quotes[].symbol` | یکی از ۱۲ نماد قراردادی بالا |
| `quotes[].broker_symbol` | نماد متناظر بروکر، ۱ تا ۳۲ نویسه |
| `quotes[].timestamp` | زمان منبع UTC به‌شکل ISO-8601، ثانیه و در صورت نیاز میلی‌ثانیه، پسوند `Z` |
| `quotes[].bid`, `ask` | عدد متناهی مثبت، `ask` نباید از `bid` کمتر باشد |
| `quotes[].last` | عدد متناهی غیرمنفی؛ برای نمادهایی که last در tick موجود نیست، MT5 ممکن است صفر بدهد |
| `quotes[].spread` | اختلاف `ask-bid` در واحد قیمت، متناهی و از صفر تا ۱٬۰۰۰٬۰۰۰ |

زمان quote باید حداکثر ۱۵ ثانیه قدیمی و حداکثر ۵ ثانیه در آینده باشد؛ زمان خارج این بازه رد می‌شود و timestamp یک نماد نباید با sequence جدیدتر عقب برود. JSON اضافی از طریق همین schema به API تحمیل نمی‌شود. relay کل بدنه را فقط پس از احراز token محلی می‌خواند، سپس اعتبارسنجی می‌کند و به **مسیر ثابت** Worker با توکن جداگانه می‌فرستد. برای درخواست خروجی `Idempotency-Key` از ترکیب `relay_id:sequence` ساخته می‌شود. state محلی در `data/replay-state.json` فقط high-water sequence، SHA-256 بدنهٔ آخر و آخرین timestamp هر نماد را نگه می‌دارد؛ خود quoteها در فایل state ذخیره نمی‌شوند. duplicate دقیق پس از پذیرش upstream پاسخ idempotent می‌گیرد؛ sequence قدیمی، timestamp عقب‌رفته یا sequence هم‌شماره با بدنهٔ متفاوت رد می‌شود. اگر state خراب/قابل‌نوشتن نباشد، درخواست fail-closed می‌شود.

`GET /health` پاسخ حداقلی می‌دهد؛ `/quotes` تنها مسیر نوشتن quote است. مسیرهای دیگر پاسخ 404، روش غیرمجاز 405، token نادرست 401، پیکربندی ناقص 503، بدنهٔ بزرگ 413 و batch نامعتبر 422 می‌گیرند. شکست/رد/redirect upstream با پاسخ sanitizeشدهٔ 502 گزارش می‌شود؛ بدنهٔ پاسخ Worker، tokenها یا دادهٔ قیمت در log چاپ نمی‌شوند. هنگام شکست درخواست، EA خطای HTTP/ترمینال را بدون محتوای بازار log می‌کند و در timer بعدی مجدداً از tick در دسترس می‌خواند؛ در فقدان tick تازه batch نمی‌فرستد. این retry دادهٔ قبلی را نگه نمی‌دارد و تضمین تحویل دقیقاً یک‌باره نیست. freshness بالاتر از ۱۵ ثانیه stale/نامعتبر است.

## مرزهای امنیتی و آزمون

- relay از Node built-ins استفاده می‌کند، روی loopback محدود است، request body را محدود می‌کند، timeout اتصال خروجی دارد، redirect را نمی‌پذیرد، token را با مقایسهٔ constant-time می‌سنجد و خروجی را فقط به host دقیق HTTPS پیکربندی‌شده می‌فرستد.
- هیچ `OrderSend`، API سفارش/position، تغییر chart، سرویس Windows، auto-start، credential repository، endpoint زنده یا اتصال واقعی در این تغییر وجود ندارد.
- Node testها فقط validator، token handling، پیکربندی fail-closed و replay guard را بررسی می‌کنند؛ در آزمون‌ها quote معتبر، قیمت نمونه یا درخواست quote به upstream وجود ندارد. اجرا از این پوشه: `node --test`.
- **موارد تأییدنشده و قدم‌های لازم برای کاربر:** در Windows/MetaEditor EA را کامپایل کنید؛ URL loopback را در MT5 WebRequest allowlist کنید؛ mapping broker خود را دستی تعیین کنید؛ token محلی و Worker را خارج repository به‌طور مستقل تنظیم کنید؛ فقط پس از مجوز کاربر، hostname و endpoint واقعی HTTPS Worker را در allowlist تنظیم و اتصال را در محیط کنترل‌شده بیازمایید. API backend فعلی هنوز endpoint فعال یا Worker اختصاصی ارائه نکرده است؛ بنابراین تا انجام این قدم‌های جداگانه هیچ integration/دریافت quote زنده ادعا نمی‌شود.
