# منصة إدارة المولدات الأهلية | Iraqi Generator Management Platform

<div align="center">

![Status](https://img.shields.io/badge/status-MVP_ready-FF5E00?style=flat-square)
![Backend](https://img.shields.io/badge/backend-FastAPI-009688?style=flat-square&logo=fastapi)
![Frontend](https://img.shields.io/badge/frontend-React_19-61DAFB?style=flat-square&logo=react)
![Database](https://img.shields.io/badge/database-MongoDB-47A248?style=flat-square&logo=mongodb)
![AI](https://img.shields.io/badge/AI-Claude_Sonnet_4.5-D97757?style=flat-square)
![License](https://img.shields.io/badge/license-Private-111111?style=flat-square)

**منصة ويب متكاملة لإدارة المولدات الأهلية في العراق — دعم كامل للعربية (RTL) مع لوحة تحكم لحظية، فوترة آلية، جباية ميدانية، ومساعد ذكي.**

[المميزات](#-المميزات) • [التشغيل المحلي](#-التشغيل-المحلي) • [الهيكلية](#-الهيكلية) • [API](#-api-reference) • [الخارطة](#-خارطة-التطوير)

</div>

---

## ✨ المميزات

### الوحدات المُنفّذة (Phase 1 - MVP)

| الوحدة | الوصف | المسار |
|---|---|---|
| 🔐 **تسجيل الدخول** | Emergent Google OAuth | `/login` |
| 📊 **لوحة التحكم** | 8 KPIs + 3 رسوم بيانية حية | `/dashboard` |
| 👥 **المشتركين** | CRUD + بحث + Excel Import/Export | `/subscribers` |
| ⚡ **المولدات** | إدارة متعددة المولدات بمواصفاتها | `/generators` |
| 📄 **الفواتير** | توليد آلي شهري + طباعة PDF | `/invoices` |
| 💰 **المدفوعات** | تتبع كل المعاملات | `/payments` |
| 🤝 **الجباية الميدانية** | تحصيل مع توقيع إلكتروني | `/collection` |
| 🔧 **الصيانة** | إدارة الأعطال والفنيين | `/maintenance` |
| ⛽ **الوقود** | شراء/استهلاك + تنبيهات | `/fuel` |
| 📢 **الشكاوى** | تسجيل ومتابعة | `/complaints` |
| 📈 **التقارير** | مالية وتشغيلية مع تصدير Excel | `/reports` |
| 🤖 **المساعد الذكي** | Claude Sonnet 4.5 - مساعد عربي مع SSE Streaming | `/ai` |

### الميزات التقنية

- 🌗 **Light/Dark Mode** — كشف تلقائي لإعدادات النظام + حفظ في LocalStorage
- 🌐 **RTL كامل** — تخطيط، خطوط (Tajawal + IBM Plex Sans Arabic)، وأرقام عربية-عراقية
- 🎨 **تصميم Swiss/صناعي** — لون أساسي Voltage Orange (#FF5E00)، حواف حادة
- 📱 **متجاوب** — يعمل على الموبايل والديسكتوب
- 🔒 **أمان** — جلسات HttpOnly cookies + Auth Gate على كل المسارات

---

## 🛠 المتطلبات

| البرنامج | الإصدار الأدنى |
|---|---|
| Python | 3.11+ |
| Node.js | 18+ |
| Yarn | 1.22+ (لا تستخدم npm) |
| MongoDB | 5.0+ (محلي أو Atlas) |

---

## 🚀 التشغيل المحلي

### 1. استنساخ المشروع
```bash
git clone https://github.com/<your-username>/iraq-generator-management.git
cd iraq-generator-management
```

### 2. إعداد المتغيرات البيئية

**Backend** — انسخ القالب وعدّل القيم:
```bash
cp backend/.env.example backend/.env
```

**Frontend** — انسخ القالب وعدّل القيم:
```bash
cp frontend/.env.example frontend/.env
```

### 3. تشغيل الـ Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate   # Linux/Mac
# venv\Scripts\activate    # Windows
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

الـ API ستكون متاحة على: `http://localhost:8001/api/`

### 4. تشغيل الـ Frontend (في تيرمينال جديد)
```bash
cd frontend
yarn install
yarn start
```

التطبيق سيُفتح تلقائياً على: `http://localhost:3000`

### 5. التشغيل الأول
- افتح `http://localhost:3000`
- اضغط **تسجيل الدخول بحساب Google**
- بعد أول تسجيل دخول، سيتم زرع بيانات تجريبية تلقائياً:
  - 3 مولدات في الكرادة والجادرية
  - 8 مشتركين بأسماء عراقية

---

## 📁 الهيكلية

```
iraq-generator-management/
├── backend/
│   ├── server.py              # FastAPI app (840 سطر، كل النقاط النهائية)
│   ├── requirements.txt       # تبعيات Python
│   ├── .env.example           # قالب المتغيرات
│   └── tests/                 # 21 اختبار pytest
│
├── frontend/
│   ├── src/
│   │   ├── App.js             # موجّه التطبيق
│   │   ├── index.css          # متغيرات الـ theme + RTL + خطوط
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── components/
│   │   │   ├── Layout.jsx     # سايد بار + هيدر
│   │   │   └── ui/            # Shadcn UI
│   │   ├── pages/             # 11 صفحة
│   │   └── lib/               # api.js + format.js
│   ├── package.json
│   ├── tailwind.config.js
│   └── .env.example
│
├── .gitignore                 # يحمي .env و node_modules
└── README.md
```

---

## 📡 API Reference

كل المسارات مُسبقة بـ `/api` ومحمية بـ Authentication (ما عدا `/api/` و `/api/auth/session`).

### Authentication
```http
POST   /api/auth/session       # تبادل session_id من OAuth
GET    /api/auth/me            # المستخدم الحالي
POST   /api/auth/logout
```

### Dashboard
```http
GET    /api/dashboard/stats    # KPIs + revenue trend + generator status
```

### Subscribers
```http
GET    /api/subscribers?search=&area=
POST   /api/subscribers
PUT    /api/subscribers/{id}
DELETE /api/subscribers/{id}
GET    /api/subscribers/export/excel   # تنزيل xlsx
POST   /api/subscribers/import/excel   # رفع xlsx
```

### Generators / Invoices / Payments / Fuel / Faults / Complaints
نمط CRUD معياري لكل وحدة. مثال:
```http
POST   /api/invoices/generate-month?month=YYYY-MM   # توليد آلي شهري
```

### AI Assistant
```http
POST   /api/ai/chat            # SSE streaming response
GET    /api/ai/sessions/{id}   # سجل المحادثة
```

تفاصيل كاملة في `backend/server.py`.

---

## 🧪 الاختبار

```bash
cd backend
pytest tests/ -v
```

النتيجة المتوقعة: **21/21 ✅** (يغطي Auth, CRUD, Excel I/O, AI streaming)

---

## 🗺 خارطة التطوير

### ✅ Phase 1 - MVP (مكتمل)
لوحة تحكم • مشتركين • فوترة • مدفوعات • جباية مع توقيع • صيانة • وقود • شكاوى • تقارير • مساعد AI • Light/Dark • Excel I/O

### 🔜 Phase 2 - قيد التخطيط
- 📲 **إشعارات حقيقية**: Twilio (SMS) + WhatsApp Cloud API + Resend (Email) — حالياً MOCKED
- 🛡 **صلاحيات الأدوار**: تفعيل RBAC على كل الـ endpoints
- 👤 **بوابة المشترك**: تسجيل برقم الهاتف + عرض الفواتير + دفع إلكتروني
- 🗺 **خريطة Leaflet**: مواقع المشتركين + الأعطال + أقرب فني
- 📴 **Offline-First للجباية**: IndexedDB queue + sync لاحقاً
- 🔐 **2FA**: TOTP للحسابات الإدارية
- 📋 **Audit Log**: تسجيل كل عمليات التعديل
- 💾 **Auto Backup**: مهمة cron لـ mongo dump
- 📱 **PWA**: تثبيت كتطبيق + Service Worker

### 🌟 Phase 3 - مستقبلي
- Multi-tenant (عدة أصحاب مولدات على نفس المنصة)
- WhatsApp Broadcast templates للفواتير
- ML model مُدرَّب على بيانات التشغيل (بدل الـ heuristics)
- تطبيق موبايل أصلي للجباة

---

## ⚠️ ميزات Mocked في النسخة الحالية

| الميزة | الحالة | الحل |
|---|---|---|
| إرسال SMS | **MOCKED** | إضافة Twilio في Phase 2 |
| إرسال WhatsApp | **MOCKED** | إضافة WhatsApp Cloud API |
| إرسال Email | **MOCKED** | إضافة Resend / SendGrid |
| PDF Server-side | يُولَّد عبر window.print() | إضافة WeasyPrint / ReportLab كاملاً |
| Maps | غير مُنفَّذ | إضافة Leaflet في Phase 2 |
| Offline mode | غير مُنفَّذ | إضافة IndexedDB في Phase 2 |
| 2FA | غير مُنفَّذ | إضافة pyotp في Phase 2 |

---

## 🔑 الحصول على المفاتيح

| المفتاح | المصدر |
|---|---|
| `EMERGENT_LLM_KEY` | من حسابك على [Emergent](https://app.emergent.sh) → Profile → Universal Key |
| `MONGO_URL` | محلياً: `mongodb://localhost:27017` — أو من [MongoDB Atlas](https://www.mongodb.com/atlas) (مجاني) |

---

## 🤝 المساهمة

هذا مشروع خاص. للتعديل:
1. أنشئ branch جديد: `git checkout -b feature/your-feature`
2. التزم بـ Clean Architecture
3. اكتب اختبارات لأي endpoint جديد
4. تأكد من `pytest` + `eslint` يعملان قبل الـ commit

---

## 📜 الترخيص

Private — جميع الحقوق محفوظة.

---

## 💬 الدعم

للأسئلة التقنية أو المشاكل: افتح Issue في هذا المستودع.

---

<div align="center">

**صُنع بـ ❤️ للسوق العراقي**

مدعوم بـ [Emergent](https://emergent.sh) • [FastAPI](https://fastapi.tiangolo.com) • [React](https://react.dev) • [Claude](https://anthropic.com)

</div>
