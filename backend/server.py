"""
منصة إدارة المولدات الأهلية - Backend
Iraqi Generator Management Platform - FastAPI Backend
"""
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, Query
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import json
import uuid
import logging
import requests
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Literal
from datetime import datetime, timezone, timedelta
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')
EMERGENT_AUTH_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"

app = FastAPI(title="Iraqi Generator Management Platform")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ---------- Helpers ----------
def now_utc():
    return datetime.now(timezone.utc)

def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat()

def new_id(prefix: str = "id") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"

# ---------- Models ----------
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    role: Literal["admin", "owner", "accountant", "collector", "technician", "subscriber"] = "admin"
    created_at: str

class Subscriber(BaseModel):
    id: str = Field(default_factory=lambda: new_id("sub"))
    full_name: str
    phone: str
    photo: Optional[str] = None
    area: Optional[str] = None
    address: Optional[str] = None
    line_number: Optional[str] = None
    amperes: float = 5.0
    lat: Optional[float] = None
    lng: Optional[float] = None
    subscription_date: str = Field(default_factory=lambda: iso(now_utc()))
    notes: Optional[str] = None
    status: Literal["active", "inactive", "suspended"] = "active"
    generator_id: Optional[str] = None
    balance: float = 0.0
    created_at: str = Field(default_factory=lambda: iso(now_utc()))

class SubscriberCreate(BaseModel):
    full_name: str
    phone: str
    photo: Optional[str] = None
    area: Optional[str] = None
    address: Optional[str] = None
    line_number: Optional[str] = None
    amperes: float = 5.0
    lat: Optional[float] = None
    lng: Optional[float] = None
    notes: Optional[str] = None
    status: Literal["active", "inactive", "suspended"] = "active"
    generator_id: Optional[str] = None

class Generator(BaseModel):
    id: str = Field(default_factory=lambda: new_id("gen"))
    name: str
    model: Optional[str] = None
    capacity_kva: float = 250.0
    area: Optional[str] = None
    status: Literal["running", "stopped", "maintenance"] = "running"
    fuel_liters: float = 0.0
    runtime_hours: float = 0.0
    price_per_ampere: float = 15000.0  # IQD
    notes: Optional[str] = None
    created_at: str = Field(default_factory=lambda: iso(now_utc()))

class GeneratorCreate(BaseModel):
    name: str
    model: Optional[str] = None
    capacity_kva: float = 250.0
    area: Optional[str] = None
    status: Literal["running", "stopped", "maintenance"] = "running"
    fuel_liters: float = 0.0
    runtime_hours: float = 0.0
    price_per_ampere: float = 15000.0
    notes: Optional[str] = None

class Invoice(BaseModel):
    id: str = Field(default_factory=lambda: new_id("inv"))
    subscriber_id: str
    subscriber_name: str
    amperes: float
    price_per_ampere: float
    amount: float
    month: str  # e.g. "2026-02"
    status: Literal["unpaid", "paid", "partial"] = "unpaid"
    paid_amount: float = 0.0
    issued_at: str = Field(default_factory=lambda: iso(now_utc()))
    due_at: Optional[str] = None
    notes: Optional[str] = None

class InvoiceCreate(BaseModel):
    subscriber_id: str
    month: str
    amount: Optional[float] = None
    notes: Optional[str] = None

class Payment(BaseModel):
    id: str = Field(default_factory=lambda: new_id("pay"))
    invoice_id: Optional[str] = None
    subscriber_id: str
    subscriber_name: str
    amount: float
    method: Literal["cash", "card", "wallet", "bank"] = "cash"
    collector: Optional[str] = None
    signature: Optional[str] = None  # base64
    note: Optional[str] = None
    created_at: str = Field(default_factory=lambda: iso(now_utc()))

class PaymentCreate(BaseModel):
    invoice_id: Optional[str] = None
    subscriber_id: str
    amount: float
    method: Literal["cash", "card", "wallet", "bank"] = "cash"
    collector: Optional[str] = None
    signature: Optional[str] = None
    note: Optional[str] = None

class FuelLog(BaseModel):
    id: str = Field(default_factory=lambda: new_id("fuel"))
    generator_id: str
    type: Literal["purchase", "consumption"] = "purchase"
    liters: float
    price_per_liter: float = 0.0
    total_cost: float = 0.0
    note: Optional[str] = None
    created_at: str = Field(default_factory=lambda: iso(now_utc()))

class FuelLogCreate(BaseModel):
    generator_id: str
    type: Literal["purchase", "consumption"] = "purchase"
    liters: float
    price_per_liter: float = 0.0
    note: Optional[str] = None

class Fault(BaseModel):
    id: str = Field(default_factory=lambda: new_id("flt"))
    title: str
    description: Optional[str] = None
    generator_id: Optional[str] = None
    subscriber_id: Optional[str] = None
    technician: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"] = "medium"
    status: Literal["open", "in_progress", "resolved"] = "open"
    cost: float = 0.0
    created_at: str = Field(default_factory=lambda: iso(now_utc()))
    resolved_at: Optional[str] = None

class FaultCreate(BaseModel):
    title: str
    description: Optional[str] = None
    generator_id: Optional[str] = None
    subscriber_id: Optional[str] = None
    technician: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"] = "medium"
    status: Literal["open", "in_progress", "resolved"] = "open"
    cost: float = 0.0

class Complaint(BaseModel):
    id: str = Field(default_factory=lambda: new_id("cmp"))
    subscriber_id: str
    subscriber_name: str
    subject: str
    body: str
    status: Literal["open", "in_progress", "resolved"] = "open"
    created_at: str = Field(default_factory=lambda: iso(now_utc()))

class ComplaintCreate(BaseModel):
    subscriber_id: str
    subject: str
    body: str

# ---------- Auth ----------
async def get_current_user(request: Request) -> dict:
    """Get current user from session_token cookie or Authorization header."""
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            session_token = auth[7:]
    if not session_token:
        raise HTTPException(status_code=401, detail="غير مصرح")
    session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="جلسة غير صالحة")
    expires_at = session["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < now_utc():
        raise HTTPException(status_code=401, detail="انتهت صلاحية الجلسة")
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="المستخدم غير موجود")
    return user

@api_router.post("/auth/session")
async def create_session(request: Request, response: Response):
    body = await request.json()
    session_id = body.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id مطلوب")
    try:
        r = requests.get(EMERGENT_AUTH_URL, headers={"X-Session-ID": session_id}, timeout=10)
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="فشل التحقق من الجلسة")
        data = r.json()
    except requests.RequestException as e:
        raise HTTPException(status_code=502, detail=f"خطأ في الاتصال: {e}")

    email = data["email"]
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        user_id = new_id("user")
        user = {
            "user_id": user_id,
            "email": email,
            "name": data.get("name", email),
            "picture": data.get("picture"),
            "role": "admin",  # First-login users are treated as admin in this POC
            "created_at": iso(now_utc()),
        }
        await db.users.insert_one(dict(user))
    else:
        # Update name/picture if changed
        await db.users.update_one(
            {"user_id": user["user_id"]},
            {"$set": {"name": data.get("name", user["name"]), "picture": data.get("picture", user.get("picture"))}}
        )

    session_token = data["session_token"]
    expires_at = now_utc() + timedelta(days=7)
    await db.user_sessions.insert_one({
        "session_token": session_token,
        "user_id": user["user_id"],
        "expires_at": expires_at,
        "created_at": now_utc(),
    })
    response.set_cookie(
        key="session_token",
        value=session_token,
        max_age=7 * 24 * 60 * 60,
        path="/",
        httponly=True,
        secure=True,
        samesite="none",
    )
    user_clean = {k: v for k, v in user.items() if k != "_id"}
    return {"user": user_clean, "session_token": session_token}

@api_router.get("/auth/me")
async def auth_me(user: dict = Depends(get_current_user)):
    return {k: v for k, v in user.items() if k != "_id"}

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}

# ---------- Dashboard ----------
@api_router.get("/dashboard/stats")
async def dashboard_stats(user: dict = Depends(get_current_user)):
    total_subs = await db.subscribers.count_documents({})
    active_subs = await db.subscribers.count_documents({"status": "active"})
    inactive_subs = total_subs - active_subs

    # Revenue calculations from payments
    today_start = now_utc().replace(hour=0, minute=0, second=0, microsecond=0)
    month_start = today_start.replace(day=1)
    year_start = today_start.replace(month=1, day=1)

    async def sum_payments(since_iso):
        cur = db.payments.find({"created_at": {"$gte": since_iso}}, {"_id": 0, "amount": 1})
        total = 0.0
        async for p in cur:
            total += float(p.get("amount", 0))
        return total

    revenue_today = await sum_payments(iso(today_start))
    revenue_month = await sum_payments(iso(month_start))
    revenue_year = await sum_payments(iso(year_start))

    # Overdue debts: unpaid invoices
    overdue = 0.0
    async for inv in db.invoices.find({"status": {"$in": ["unpaid", "partial"]}}, {"_id": 0, "amount": 1, "paid_amount": 1}):
        overdue += float(inv.get("amount", 0)) - float(inv.get("paid_amount", 0))

    # Fuel consumption (this month)
    fuel_consumed = 0.0
    fuel_purchased = 0.0
    async for f in db.fuel_logs.find({"created_at": {"$gte": iso(month_start)}}, {"_id": 0, "type": 1, "liters": 1}):
        if f.get("type") == "consumption":
            fuel_consumed += float(f.get("liters", 0))
        else:
            fuel_purchased += float(f.get("liters", 0))

    # Generator statuses
    gens = await db.generators.find({}, {"_id": 0}).to_list(100)
    gen_status = {"running": 0, "stopped": 0, "maintenance": 0}
    for g in gens:
        gen_status[g.get("status", "stopped")] = gen_status.get(g.get("status", "stopped"), 0) + 1

    # Revenue trend - last 7 days
    trend = []
    for i in range(6, -1, -1):
        day = today_start - timedelta(days=i)
        day_end = day + timedelta(days=1)
        cur = db.payments.find({"created_at": {"$gte": iso(day), "$lt": iso(day_end)}}, {"_id": 0, "amount": 1})
        total = 0.0
        async for p in cur:
            total += float(p.get("amount", 0))
        trend.append({"day": day.strftime("%Y-%m-%d"), "amount": total})

    # Open faults
    open_faults = await db.faults.count_documents({"status": {"$in": ["open", "in_progress"]}})

    return {
        "total_subscribers": total_subs,
        "active_subscribers": active_subs,
        "inactive_subscribers": inactive_subs,
        "revenue_today": revenue_today,
        "revenue_month": revenue_month,
        "revenue_year": revenue_year,
        "overdue_debts": overdue,
        "fuel_consumed_month": fuel_consumed,
        "fuel_purchased_month": fuel_purchased,
        "generators": gen_status,
        "open_faults": open_faults,
        "revenue_trend": trend,
    }

# ---------- Subscribers ----------
@api_router.get("/subscribers")
async def list_subscribers(user: dict = Depends(get_current_user), search: Optional[str] = None, area: Optional[str] = None):
    q = {}
    if search:
        q["$or"] = [
            {"full_name": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}},
            {"line_number": {"$regex": search, "$options": "i"}},
        ]
    if area:
        q["area"] = area
    docs = await db.subscribers.find(q, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return docs

@api_router.post("/subscribers")
async def create_subscriber(payload: SubscriberCreate, user: dict = Depends(get_current_user)):
    sub = Subscriber(**payload.model_dump())
    await db.subscribers.insert_one(sub.model_dump())
    return sub.model_dump()

@api_router.get("/subscribers/{sub_id}")
async def get_subscriber(sub_id: str, user: dict = Depends(get_current_user)):
    doc = await db.subscribers.find_one({"id": sub_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "غير موجود")
    return doc

@api_router.put("/subscribers/{sub_id}")
async def update_subscriber(sub_id: str, payload: SubscriberCreate, user: dict = Depends(get_current_user)):
    res = await db.subscribers.update_one({"id": sub_id}, {"$set": payload.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "غير موجود")
    return await db.subscribers.find_one({"id": sub_id}, {"_id": 0})

@api_router.delete("/subscribers/{sub_id}")
async def delete_subscriber(sub_id: str, user: dict = Depends(get_current_user)):
    res = await db.subscribers.delete_one({"id": sub_id})
    return {"deleted": res.deleted_count}

@api_router.get("/subscribers/{sub_id}/invoices")
async def subscriber_invoices(sub_id: str, user: dict = Depends(get_current_user)):
    return await db.invoices.find({"subscriber_id": sub_id}, {"_id": 0}).sort("issued_at", -1).to_list(500)

@api_router.get("/subscribers/{sub_id}/payments")
async def subscriber_payments(sub_id: str, user: dict = Depends(get_current_user)):
    return await db.payments.find({"subscriber_id": sub_id}, {"_id": 0}).sort("created_at", -1).to_list(500)

# ---------- Excel Import / Export ----------
@api_router.get("/subscribers/export/excel")
async def export_subscribers_excel(user: dict = Depends(get_current_user)):
    docs = await db.subscribers.find({}, {"_id": 0}).sort("created_at", -1).to_list(5000)
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "المشتركين"
    ws.sheet_view.rightToLeft = True
    headers = ["الاسم الكامل", "رقم الهاتف", "المنطقة", "العنوان", "رقم الخط", "الأمبيرات", "الحالة", "تاريخ الاشتراك", "ملاحظات"]
    header_fill = PatternFill("solid", fgColor="111111")
    header_font = Font(bold=True, color="FFFFFF", size=12)
    thin = Side(border_style="thin", color="999999")
    border = Border(top=thin, bottom=thin, left=thin, right=thin)
    for i, h in enumerate(headers, 1):
        c = ws.cell(row=1, column=i, value=h)
        c.fill = header_fill
        c.font = header_font
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = border
    for r, d in enumerate(docs, start=2):
        row = [d.get("full_name", ""), d.get("phone", ""), d.get("area", ""), d.get("address", ""),
               d.get("line_number", ""), d.get("amperes", ""), d.get("status", ""),
               d.get("subscription_date", "")[:10], d.get("notes", "")]
        for i, val in enumerate(row, 1):
            c = ws.cell(row=r, column=i, value=val)
            c.border = border
            c.alignment = Alignment(horizontal="right", vertical="center")
    for col in ws.columns:
        max_len = max((len(str(c.value)) for c in col if c.value is not None), default=10)
        ws.column_dimensions[col[0].column_letter].width = min(max_len + 4, 40)

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = f"subscribers_{now_utc().strftime('%Y%m%d_%H%M%S')}.xlsx"
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

@api_router.post("/subscribers/import/excel")
async def import_subscribers_excel(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    data = await file.read()
    try:
        wb = openpyxl.load_workbook(io.BytesIO(data), data_only=True)
    except Exception as e:
        raise HTTPException(400, f"ملف غير صالح: {e}")
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        return {"created": 0, "errors": ["الملف فارغ"]}
    headers = [str(h).strip() if h else "" for h in rows[0]]
    # Mapping flexible (Arabic or English)
    def idx(*names):
        for n in names:
            if n in headers:
                return headers.index(n)
        return -1
    i_name = idx("الاسم الكامل", "الاسم", "name", "Name", "full_name")
    i_phone = idx("رقم الهاتف", "الهاتف", "phone", "Phone")
    i_area = idx("المنطقة", "area", "Area")
    i_addr = idx("العنوان", "address", "Address")
    i_line = idx("رقم الخط", "line", "line_number")
    i_amp = idx("الأمبيرات", "amperes", "Amperes")
    i_status = idx("الحالة", "status")
    i_notes = idx("ملاحظات", "notes")

    created = 0
    errors = []
    for r_idx, row in enumerate(rows[1:], start=2):
        try:
            name = row[i_name] if i_name >= 0 else None
            phone = row[i_phone] if i_phone >= 0 else None
            if not name or not phone:
                continue
            sub = Subscriber(
                full_name=str(name),
                phone=str(phone),
                area=str(row[i_area]) if i_area >= 0 and row[i_area] else None,
                address=str(row[i_addr]) if i_addr >= 0 and row[i_addr] else None,
                line_number=str(row[i_line]) if i_line >= 0 and row[i_line] else None,
                amperes=float(row[i_amp]) if i_amp >= 0 and row[i_amp] else 5.0,
                status=str(row[i_status]) if i_status >= 0 and row[i_status] in ("active", "inactive", "suspended") else "active",
                notes=str(row[i_notes]) if i_notes >= 0 and row[i_notes] else None,
            )
            await db.subscribers.insert_one(sub.model_dump())
            created += 1
        except Exception as e:
            errors.append(f"الصف {r_idx}: {e}")
    return {"created": created, "errors": errors[:20]}

# ---------- Generators ----------
@api_router.get("/generators")
async def list_generators(user: dict = Depends(get_current_user)):
    return await db.generators.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)

@api_router.post("/generators")
async def create_generator(payload: GeneratorCreate, user: dict = Depends(get_current_user)):
    gen = Generator(**payload.model_dump())
    await db.generators.insert_one(gen.model_dump())
    return gen.model_dump()

@api_router.put("/generators/{gen_id}")
async def update_generator(gen_id: str, payload: GeneratorCreate, user: dict = Depends(get_current_user)):
    res = await db.generators.update_one({"id": gen_id}, {"$set": payload.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "غير موجود")
    return await db.generators.find_one({"id": gen_id}, {"_id": 0})

@api_router.delete("/generators/{gen_id}")
async def delete_generator(gen_id: str, user: dict = Depends(get_current_user)):
    res = await db.generators.delete_one({"id": gen_id})
    return {"deleted": res.deleted_count}

# ---------- Invoices ----------
@api_router.get("/invoices")
async def list_invoices(user: dict = Depends(get_current_user), status: Optional[str] = None, month: Optional[str] = None):
    q = {}
    if status:
        q["status"] = status
    if month:
        q["month"] = month
    return await db.invoices.find(q, {"_id": 0}).sort("issued_at", -1).to_list(1000)

@api_router.post("/invoices")
async def create_invoice(payload: InvoiceCreate, user: dict = Depends(get_current_user)):
    sub = await db.subscribers.find_one({"id": payload.subscriber_id}, {"_id": 0})
    if not sub:
        raise HTTPException(404, "المشترك غير موجود")
    gen = None
    if sub.get("generator_id"):
        gen = await db.generators.find_one({"id": sub["generator_id"]}, {"_id": 0})
    price_per_ampere = (gen or {}).get("price_per_ampere", 15000.0)
    amperes = float(sub.get("amperes", 5.0))
    amount = payload.amount if payload.amount is not None else amperes * price_per_ampere

    inv = Invoice(
        subscriber_id=sub["id"],
        subscriber_name=sub["full_name"],
        amperes=amperes,
        price_per_ampere=price_per_ampere,
        amount=amount,
        month=payload.month,
        due_at=iso(now_utc() + timedelta(days=15)),
        notes=payload.notes,
    )
    await db.invoices.insert_one(inv.model_dump())
    return inv.model_dump()

@api_router.post("/invoices/generate-month")
async def generate_month_invoices(month: str, user: dict = Depends(get_current_user)):
    """Auto-generate invoices for all active subscribers for the given month (YYYY-MM)."""
    subs = await db.subscribers.find({"status": "active"}, {"_id": 0}).to_list(5000)
    created = 0
    for s in subs:
        # skip if already exists
        existing = await db.invoices.find_one({"subscriber_id": s["id"], "month": month})
        if existing:
            continue
        gen = None
        if s.get("generator_id"):
            gen = await db.generators.find_one({"id": s["generator_id"]}, {"_id": 0})
        ppa = (gen or {}).get("price_per_ampere", 15000.0)
        amp = float(s.get("amperes", 5.0))
        inv = Invoice(
            subscriber_id=s["id"],
            subscriber_name=s["full_name"],
            amperes=amp,
            price_per_ampere=ppa,
            amount=amp * ppa,
            month=month,
            due_at=iso(now_utc() + timedelta(days=15)),
        )
        await db.invoices.insert_one(inv.model_dump())
        created += 1
    return {"created": created}

@api_router.delete("/invoices/{inv_id}")
async def delete_invoice(inv_id: str, user: dict = Depends(get_current_user)):
    res = await db.invoices.delete_one({"id": inv_id})
    return {"deleted": res.deleted_count}

# ---------- Payments ----------
@api_router.get("/payments")
async def list_payments(user: dict = Depends(get_current_user)):
    return await db.payments.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)

@api_router.post("/payments")
async def create_payment(payload: PaymentCreate, user: dict = Depends(get_current_user)):
    sub = await db.subscribers.find_one({"id": payload.subscriber_id}, {"_id": 0})
    if not sub:
        raise HTTPException(404, "المشترك غير موجود")
    pay = Payment(
        invoice_id=payload.invoice_id,
        subscriber_id=sub["id"],
        subscriber_name=sub["full_name"],
        amount=payload.amount,
        method=payload.method,
        collector=payload.collector or user.get("name"),
        signature=payload.signature,
        note=payload.note,
    )
    await db.payments.insert_one(pay.model_dump())

    # Update invoice if linked
    if payload.invoice_id:
        inv = await db.invoices.find_one({"id": payload.invoice_id}, {"_id": 0})
        if inv:
            new_paid = float(inv.get("paid_amount", 0)) + payload.amount
            status = "paid" if new_paid >= float(inv["amount"]) else "partial"
            await db.invoices.update_one(
                {"id": payload.invoice_id},
                {"$set": {"paid_amount": new_paid, "status": status}}
            )
    return pay.model_dump()

# ---------- Fuel ----------
@api_router.get("/fuel")
async def list_fuel(user: dict = Depends(get_current_user)):
    return await db.fuel_logs.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)

@api_router.post("/fuel")
async def add_fuel(payload: FuelLogCreate, user: dict = Depends(get_current_user)):
    total = payload.liters * payload.price_per_liter
    log = FuelLog(**payload.model_dump(), total_cost=total)
    await db.fuel_logs.insert_one(log.model_dump())
    # Update generator fuel level
    gen = await db.generators.find_one({"id": payload.generator_id}, {"_id": 0})
    if gen:
        delta = payload.liters if payload.type == "purchase" else -payload.liters
        new_level = max(0, float(gen.get("fuel_liters", 0)) + delta)
        await db.generators.update_one({"id": payload.generator_id}, {"$set": {"fuel_liters": new_level}})
    return log.model_dump()

# ---------- Faults / Maintenance ----------
@api_router.get("/faults")
async def list_faults(user: dict = Depends(get_current_user)):
    return await db.faults.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)

@api_router.post("/faults")
async def create_fault(payload: FaultCreate, user: dict = Depends(get_current_user)):
    f = Fault(**payload.model_dump())
    if f.status == "resolved":
        f.resolved_at = iso(now_utc())
    await db.faults.insert_one(f.model_dump())
    return f.model_dump()

@api_router.put("/faults/{fid}")
async def update_fault(fid: str, payload: FaultCreate, user: dict = Depends(get_current_user)):
    update = payload.model_dump()
    if payload.status == "resolved":
        update["resolved_at"] = iso(now_utc())
    res = await db.faults.update_one({"id": fid}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "غير موجود")
    return await db.faults.find_one({"id": fid}, {"_id": 0})

@api_router.delete("/faults/{fid}")
async def delete_fault(fid: str, user: dict = Depends(get_current_user)):
    res = await db.faults.delete_one({"id": fid})
    return {"deleted": res.deleted_count}

# ---------- Complaints ----------
@api_router.get("/complaints")
async def list_complaints(user: dict = Depends(get_current_user)):
    return await db.complaints.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)

@api_router.post("/complaints")
async def create_complaint(payload: ComplaintCreate, user: dict = Depends(get_current_user)):
    sub = await db.subscribers.find_one({"id": payload.subscriber_id}, {"_id": 0})
    name = sub["full_name"] if sub else "—"
    c = Complaint(subscriber_id=payload.subscriber_id, subscriber_name=name, subject=payload.subject, body=payload.body)
    await db.complaints.insert_one(c.model_dump())
    return c.model_dump()

# ---------- AI Assistant (Claude Sonnet 4.5) ----------
class AIRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    context_type: Optional[Literal["chat", "fuel_predict", "revenue_analysis", "fault_predict"]] = "chat"

@api_router.post("/ai/chat")
async def ai_chat(payload: AIRequest, user: dict = Depends(get_current_user)):
    """Stream Claude Sonnet 4.5 response."""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone

    # Build context from DB
    stats_ctx = ""
    if payload.context_type in ("fuel_predict", "revenue_analysis", "fault_predict"):
        # gather lightweight stats
        total_subs = await db.subscribers.count_documents({})
        gens = await db.generators.find({}, {"_id": 0}).to_list(50)
        fuel_logs = await db.fuel_logs.find({}, {"_id": 0}).sort("created_at", -1).to_list(50)
        pays_30 = await db.payments.find({"created_at": {"$gte": iso(now_utc() - timedelta(days=30))}}, {"_id": 0}).to_list(500)
        faults = await db.faults.find({}, {"_id": 0}).sort("created_at", -1).to_list(50)
        stats_ctx = (
            f"\n\n[بيانات النظام - استخدمها كمرجع للتحليل]\n"
            f"عدد المشتركين الكلي: {total_subs}\n"
            f"المولدات: {json.dumps(gens, ensure_ascii=False)[:1500]}\n"
            f"سجلات الوقود الأخيرة: {json.dumps(fuel_logs, ensure_ascii=False)[:1500]}\n"
            f"مدفوعات آخر 30 يوماً: {len(pays_30)} عملية، إجمالي = {sum(float(p.get('amount',0)) for p in pays_30):.0f} د.ع\n"
            f"آخر الأعطال: {json.dumps(faults, ensure_ascii=False)[:1000]}\n"
        )

    system_msg = (
        "أنت المساعد الذكي لمنصة إدارة المولدات الأهلية في العراق. "
        "تجيب دائماً باللغة العربية الفصحى الواضحة، مع لمسة من اللهجة العراقية عند الحاجة. "
        "تقدم نصائح عملية حول إدارة المولدات، توقع الأعطال، استهلاك الوقود، تحليل الإيرادات، "
        "وتحسين كفاءة التشغيل. كن مختصراً، عملياً، ومنظماً بنقاط."
    )

    session_id = payload.session_id or new_id("aisess")
    user_text = payload.message + stats_ctx

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system_msg,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    # Save user message
    await db.ai_messages.insert_one({
        "session_id": session_id,
        "user_id": user["user_id"],
        "role": "user",
        "content": payload.message,
        "created_at": iso(now_utc()),
    })

    async def event_generator():
        full_text = ""
        try:
            async for ev in chat.stream_message(UserMessage(text=user_text)):
                if isinstance(ev, TextDelta):
                    full_text += ev.content
                    yield f"data: {json.dumps({'delta': ev.content})}\n\n"
                elif isinstance(ev, StreamDone):
                    break
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
        # save assistant message
        await db.ai_messages.insert_one({
            "session_id": session_id,
            "user_id": user["user_id"],
            "role": "assistant",
            "content": full_text,
            "created_at": iso(now_utc()),
        })
        yield f"data: {json.dumps({'done': True, 'session_id': session_id})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )

@api_router.get("/ai/sessions/{session_id}")
async def ai_history(session_id: str, user: dict = Depends(get_current_user)):
    msgs = await db.ai_messages.find(
        {"session_id": session_id, "user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", 1).to_list(500)
    return msgs

# ---------- Health ----------
@api_router.get("/")
async def root():
    return {"app": "Iraqi Generator Management", "status": "ok"}

# ---------- Seed (dev helper) ----------
@api_router.post("/dev/seed")
async def seed(user: dict = Depends(get_current_user)):
    """Seed demo data if database is empty (idempotent)."""
    gen_count = await db.generators.count_documents({})
    if gen_count == 0:
        gens = [
            Generator(name="مولدة الحي الأول", model="Perkins 250kVA", capacity_kva=250, area="الكرادة", status="running", fuel_liters=320, runtime_hours=1280, price_per_ampere=15000),
            Generator(name="مولدة الحي الثاني", model="Cummins 400kVA", capacity_kva=400, area="الجادرية", status="running", fuel_liters=180, runtime_hours=2410, price_per_ampere=14000),
            Generator(name="مولدة الاحتياط", model="Volvo 150kVA", capacity_kva=150, area="الكرادة", status="maintenance", fuel_liters=50, runtime_hours=890, price_per_ampere=15000),
        ]
        for g in gens:
            await db.generators.insert_one(g.model_dump())

    sub_count = await db.subscribers.count_documents({})
    if sub_count == 0:
        gens = await db.generators.find({}, {"_id": 0}).to_list(10)
        gid1 = gens[0]["id"] if gens else None
        gid2 = gens[1]["id"] if len(gens) > 1 else gid1
        demo = [
            ("أحمد علي حسن", "07712345678", "الكرادة", 5, gid1),
            ("محمد جاسم الكاظمي", "07801234567", "الكرادة", 10, gid1),
            ("فاطمة عبد الله", "07901234568", "الجادرية", 5, gid2),
            ("علي حسين السامرائي", "07712345679", "الكرادة", 15, gid1),
            ("زينب محمود", "07801234568", "الجادرية", 5, gid2),
            ("حسن عبد الكريم", "07901234569", "الكرادة", 10, gid1),
            ("نور الهدى صالح", "07712345670", "الجادرية", 5, gid2),
            ("كاظم جابر", "07801234569", "الكرادة", 20, gid1),
        ]
        for name, phone, area, amp, gid in demo:
            s = Subscriber(full_name=name, phone=phone, area=area, amperes=amp, generator_id=gid,
                           line_number=f"L-{uuid.uuid4().hex[:4].upper()}", address=f"{area} - زقاق {amp}")
            await db.subscribers.insert_one(s.model_dump())

    return {"ok": True, "generators": await db.generators.count_documents({}), "subscribers": await db.subscribers.count_documents({})}

# ---------- App setup ----------
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
