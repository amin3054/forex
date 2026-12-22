# ساختار API

**پیشوند:** `/api/v1`  
**وضعیت:** قرارداد پیشنهادی برای پیاده‌سازی بعدی؛ هنوز endpoint فعالی وجود ندارد.  
**فرمت:** JSON، UTF-8، زمان UTC، pagination با cursor.

تمام routeهای `/admin/*` و داده‌های خصوصی به session مدیر نیاز دارند. سرور فقط schemaهای allowlistشده را می‌پذیرد. خطاها ساخت‌یافته‌اند و شامل `code`، `message_fa` و `request_id` هستند؛ متن داخلی، stack trace یا credential در پاسخ نمی‌آید.

## هویت و نشست

| روش | مسیر | شرح |
|---|---|---|
| `POST` | `/auth/email-otp/start` | درخواست OTP برای ایمیل مدیر ازپیش‌ثبت‌شده؛ پاسخ یکنواخت برای جلوگیری از افشای وجود حساب |
| `POST` | `/auth/email-otp/verify` | تأیید challenge، شمارندهٔ تلاش و صدور cookie امن HttpOnly/Secure/SameSite |
| `POST` | `/auth/totp/verify` | مسیر جایگزین فقط وقتی TOTP برای مدیر فعال است |
| `GET` | `/auth/session` | وضعیت session جاری |
| `POST` | `/auth/logout` | ابطال session جاری و پاک‌کردن cookie |

هر OTP کوتاه‌عمر، یک‌بارمصرف و دارای سقف تلاش است. کد در سرور HMAC می‌شود. به‌دلیل محدودیت Email Service رایگان، ارسال به مقصدی ممکن است که در حساب Cloudflare تأیید شده باشد؛ اگر شرط فراهم نشود، ورود پیش از Production مسدود می‌ماند تا TOTP طبق سیاست fallback فعال شود.

## سلامت و داده

| روش | مسیر | دسترسی | هدف |
|---|---|---|---|
| `GET` | `/health` | عمومی، حداقلی | فقط زنده‌بودن API و نسخه؛ بدون شناسه/secret منابع |
| `GET` | `/status` | مدیر | تازگی داده، وضعیت connector و quota guard |
| `GET` | `/news` | مدیر | feed خبری با cursor، زبان و فیلتر منبع/دارایی |
| `GET` | `/news/{newsId}` | مدیر | metadata و محتوای مجاز همان خبر |
| `GET` | `/stories` | مدیر | storyها، بازهٔ فعالیت، اعضا و طبقه‌بندی مختصر |
| `GET` | `/stories/{storyId}` | مدیر | مدارک و خبرهای مرتبط در retention موجود |
| `POST` | `/stories/{storyId}/analyze` | مدیر | تحلیل درخواستی story؛ خروجی transient و با شناسهٔ منبع |
| `GET` | `/calendar/events` | مدیر | رویدادهای آینده/گذشته با ارز و بازهٔ UTC؛ حداکثر دادهٔ نگهداری‌شده |
| `GET` | `/markets/assets` | مدیر | فهرست دارایی‌های فعال و وضعیت داده |
| `GET` | `/markets/bars` | مدیر | کندل‌های یک‌دقیقه‌ای ۹۰روزه؛ نماد و بازه اجباری |
| `GET` | `/markets/live` | مدیر، ارتقای WebSocket | قیمت زنده و freshness؛ پاسخ باید stale بودن را صریح کند |
| `GET` | `/alerts` | مدیر | هشدارهای حداکثر ۳۰روزه و cursor |
| `POST` | `/alerts/{alertId}/ack` | مدیر | ثبت مشاهده/تأیید با idempotency |
| `GET` | `/settings` | مدیر | تنظیمات رابط، ساعات سکوت و آستانه‌ها |
| `PATCH` | `/settings` | مدیر | تغییر تنظیمات مجاز با validation و audit |
| `POST` | `/notifications/subscriptions` | مدیر | ثبت browser push با endpoint/keys رمز‌شده |
| `DELETE` | `/notifications/subscriptions/{id}` | مدیر | حذف subscription لغوشده |

## ingest از Relay

`POST /api/v1/ingest/mt5/quotes` تنها مسیر write قیمت از Relay است. هر درخواست شامل batch حداکثر ۱۲ quote، شناسهٔ Relay، sequence یکتا، زمان UTC منبع، bid/ask/last و broker symbol است. پاسخ duplicate به‌شکل idempotent پذیرفته می‌شود. اعتبارسنجی شامل HMAC/token، freshness، نماد allowlist، عدد محدود و timestamp monotonic است.

توکن اختصاصی Relay مجاز به ورود کاربر، خواندن داده یا عملیات معاملاتی نیست. دادهٔ نامعتبر رد می‌شود و فقط کد خطای sanitizeشده log می‌شود. هیچ مسیر API سفارش، ویرایش پوزیشن، stop-loss یا معامله ندارد.

## جریان رخدادها

`GET /api/v1/stream` یک SSE احراز‌شده برای رخدادهای `news.created`، `story.updated`، `calendar.changed`، `alert.created` و `source.health` می‌دهد. payload مختصر، cursorدار و شامل `event_id` است؛ heartbeat و reconnect با `Last-Event-ID` پشتیبانی می‌شود.

`GET /api/v1/markets/live` پس از upgrade به WebSocket، کانال قیمت در لحظه را ارائه می‌دهد. این WebSocket فقط برای نیاز پنج‌ثانیه‌ای بازار است؛ دیگر اعلان‌ها از SSE می‌آیند. اتصال‌ها نیازمند session، محدودیت تعداد و timeout هستند.

## تحلیل درخواستی story

بدنهٔ `POST /stories/{storyId}/analyze` شامل نوع تحلیل (`immediate`، `multi_day` یا `full`)، زبان پاسخ (`fa`) و شناسهٔ اعضای story است. پاسخ موفق شامل سه سناریوی مشروط، افق، محرک، عوامل ابطال، شواهد مثبت/متناقض، نگاشت دارایی و uncertainty است. هر ادعا باید منبع‌دار باشد. عدد احتمال فقط در صورت کالیبراسیون و تأیید نسخهٔ مدل ظاهر می‌شود؛ وگرنه خروجی کیفی می‌ماند.

اگر quota یا provider در دسترس نباشد، `AI_QUOTA_EXHAUSTED` یا `AI_UNAVAILABLE` برمی‌گردد و ingest خبری مستقل ادامه می‌یابد. متن تفصیلی تحلیل در تاریخچه ذخیره نمی‌شود.

## قواعد عمومی API

- HTTPS اجباری در Production؛ CORS فقط origin همان Pages project و staging جدا.
- تمام timestampهای ورودی UTC هستند؛ زمان تهران تنها در تنظیمات/نمایش است.
- pagination، حداکثر اندازهٔ بدنه، فیلترهای مجاز و queryهای indexed برای جلوگیری از مصرف بی‌رویه تعریف می‌شوند.
- نرخ endpoint ورود و Relay محدود است. پاسخ 429 دارای `Retry-After` است.
- `request_id` برای ردیابی است، ولی شامل email، OTP، token یا محتوای مالی حساس نیست.
- هیچ route عمومی برای اجرای arbitrary SQL، دریافت raw news، AI proxy عمومی یا ارسال سفارش MT5 وجود ندارد.
