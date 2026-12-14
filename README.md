# نوفمبر — موقع وكالة التسويق

موقع ثابت (HTML/CSS/JS بدون build) مبني على دليل الهوية البصرية «العدد ٠١ — NOVEMBER 2026».

## التشغيل محليًا

```bash
python3 -m http.server 8000
```

ثم افتح `http://localhost:8000`. أي استضافة ملفات ثابتة تكفي (Netlify، Vercel، GitHub Pages، Railway…).

## قبل النشر

- **رقم الواتساب:** في `index.html` عدّل `<meta name="whatsapp-number" content="">` وضع الرقم بصيغة دولية بدون `+` (مثال `9665XXXXXXXX`). بدونه يعرض النموذج رسالة أن القناة لم تُربط.
- **صورة المشاركة:** `og:image` مسار نسبي؛ غيّره لرابط كامل بعد معرفة الدومين.
- حسابات السوشال والبريد غير مضافة لأنها لم تُحدَّد بعد.

## البنية

| المسار | المحتوى |
|---|---|
| `index.html` | الصفحة كاملة (RTL، عربي) |
| `assets/css/style.css` | الهوية: الألوان، الخطوط، الشعار (صندوق 3:2 وشبك 15×10)، الأقسام |
| `assets/js/main.js` | حركة GSAP + ScrollTrigger، محادثة الواتساب، النموذج |
| `assets/vendor/` | GSAP 3.15 و ScrollTrigger (محليًا بدون CDN) |
| `assets/fonts/` | Noto Kufi Arabic · Amiri · Space Grotesk (OFL) |

## الهوية في الموقع

الألوان: حبر `#111111` · أبيض `#FFFFFF` · ورق جرايد `#EDEBE6` · رمادي الحديد `#5E5E5A` · أزرق الصناديق `#1F4BD8` (للمسة فقط).
الشعار يُبنى بـ CSS (`.logo`) ويدعم النسخ: الأساسي، `logo--inverse`، `logo--blue`.

الحركة تحترم `prefers-reduced-motion`: يُعرض المحتوى مباشرة بدون حركة.
