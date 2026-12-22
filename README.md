# Forex Intelligence Cockpit

ترمینال اطلاعات مالی فارسی برای خبرها، تقویم اقتصادی و واکنش بازار. این مخزن در مرحلهٔ آغاز معماری است و هنوز نرم‌افزار اجرایی یا deployment ندارد.

## اسناد مرجع

- [مشخصات ثابت پروژه](PROJECT_SPEC.md)
- [وضعیت پیاده‌سازی و فاز بعدی](IMPLEMENTATION_STATUS.md)
- [تصمیم‌های معماری](DECISIONS.md)
- [معماری سامانه](docs/architecture/ARCHITECTURE.md)
- [طرح D1](docs/architecture/DATABASE_SCHEMA.md)
- [قرارداد API](docs/architecture/API_STRUCTURE.md)
- [ظرفیت رایگان Cloudflare و GitHub](docs/architecture/FREE_TIER_VERIFICATION.md)

## وضعیت فعلی

فاز ۱ فقط اسناد، migration اولیه و اسکلت workspace را آماده کرده است. هیچ سرویس Cloudflare ساخته یا deploy نشده و هیچ مخزن remote عمومی GitHub ایجاد نشده است. دسترسی به source feedها، ایمیل مدیر، نام‌های broker در MT5 و آزمون backup هنوز باز است.

## محیط توسعهٔ اولیه

- Node.js: نسخهٔ 22
- pnpm: نسخهٔ 11
- نصب dependency انجام نشده است.
- از ریشهٔ پروژه، پس از شروع فاز ۲ می‌توان `pnpm install` را اجرا کرد؛ در این مرحله workspace عمداً فاقد packageهای اپلیکیشن است.

## قاعدهٔ سهمیهٔ بازار

دادهٔ زنده از MT5 هر پنج ثانیه جمع‌آوری می‌شود. D1 رایگان نمی‌تواند ۱۲ نماد را با همین فاصله به‌صورت ردیف دائمی ذخیره کند؛ تاریخچه به کندل‌های یک‌دقیقه‌ای تبدیل می‌شود. برای جزئیات به مشخصات پروژه و طرح داده رجوع کنید.
