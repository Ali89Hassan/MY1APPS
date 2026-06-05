import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Printer, Wand2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { formatIQD, formatDate, currentMonth } from "@/lib/format";

const STATUS = { unpaid: { l: "غير مدفوعة", cls: "border-destructive/50 text-destructive" }, paid: { l: "مدفوعة", cls: "border-success/50 text-success" }, partial: { l: "جزئية", cls: "border-warning/50 text-warning" } };

export default function Invoices() {
  const [items, setItems] = useState([]);
  const [subs, setSubs] = useState([]);
  const [month, setMonth] = useState(currentMonth());
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ subscriber_id: "", month: currentMonth(), amount: "" });
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState({ invoice_id: "", subscriber_id: "", amount: 0, method: "cash" });

  const load = useCallback(async () => {
    const params = {};
    if (filter !== "all") params.status = filter;
    if (month) params.month = month;
    const { data } = await api.get("/invoices", { params });
    setItems(data);
  }, [filter, month]);
  useEffect(() => { api.get("/subscribers").then(({ data }) => setSubs(data)); }, []);
  useEffect(() => { load(); }, [load]);

  const createInvoice = async () => {
    if (!form.subscriber_id) return toast.error("اختر مشترك");
    try {
      await api.post("/invoices", {
        subscriber_id: form.subscriber_id,
        month: form.month,
        amount: form.amount ? Number(form.amount) : undefined,
      });
      toast.success("تم إنشاء الفاتورة");
      setOpen(false); load();
    } catch { toast.error("فشل إنشاء الفاتورة"); }
  };

  const generateMonth = async () => {
    try {
      const { data } = await api.post(`/invoices/generate-month?month=${month}`);
      toast.success(`تم إنشاء ${data.created} فاتورة لشهر ${month}`);
      load();
    } catch { toast.error("فشل التوليد"); }
  };

  const printInvoice = (inv) => {
    const win = window.open("", "_blank");
    if (!win) return;
    const doc = win.document;

    // Build HTML via safe DOM APIs (no document.write, no innerHTML with user data)
    doc.documentElement.setAttribute("lang", "ar");
    doc.documentElement.setAttribute("dir", "rtl");

    const head = doc.head;
    const meta = doc.createElement("meta"); meta.setAttribute("charset", "utf-8"); head.appendChild(meta);
    const title = doc.createElement("title"); title.textContent = `فاتورة ${inv.id}`; head.appendChild(title);
    const style = doc.createElement("style");
    style.textContent = `
      body{font-family:Tajawal,Arial,sans-serif;padding:40px;direction:rtl;}
      .head{display:flex;justify-content:space-between;border-bottom:3px solid #FF5E00;padding-bottom:16px;margin-bottom:24px;}
      .brand{font-weight:900;font-size:22px;}
      table{width:100%;border-collapse:collapse;margin-top:16px;}
      td,th{border:1px solid #ddd;padding:10px;text-align:right;}
      th{background:#111;color:#fff;}
      .total{font-size:24px;font-weight:900;color:#FF5E00;}
      .meta{color:#666;font-size:13px;}
    `;
    head.appendChild(style);

    const body = doc.body;
    const make = (tag, props = {}, text) => {
      const el = doc.createElement(tag);
      Object.entries(props).forEach(([k, v]) => {
        if (k === "className") el.className = v;
        else if (k === "style") el.setAttribute("style", v);
        else el.setAttribute(k, v);
      });
      if (text !== undefined) el.textContent = text;
      return el;
    };
    const cell = (tag, text) => make(tag, {}, text);

    const header = make("div", { className: "head" });
    const left = make("div");
    left.appendChild(make("div", { className: "brand" }, "منصة المولدات الأهلية"));
    left.appendChild(make("div", { className: "meta" }, "فاتورة استهلاك شهرية"));
    const right = make("div", { style: "text-align:left" });
    const idLine = make("div"); idLine.appendChild(doc.createTextNode("رقم الفاتورة: "));
    const idBold = make("b", {}, inv.id); idLine.appendChild(idBold);
    right.appendChild(idLine);
    right.appendChild(make("div", {}, `التاريخ: ${formatDate(inv.issued_at)}`));
    header.appendChild(left); header.appendChild(right);
    body.appendChild(header);

    const table = make("table");
    const addRow = (cells) => {
      const tr = make("tr");
      cells.forEach(([tag, txt, attrs = {}]) => {
        const el = cell(tag, txt);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        tr.appendChild(el);
      });
      table.appendChild(tr);
    };
    addRow([["th", "المشترك"], ["td", inv.subscriber_name], ["th", "الشهر"], ["td", inv.month]]);
    addRow([["th", "الأمبيرات"], ["td", String(inv.amperes)], ["th", "سعر الأمبير"], ["td", formatIQD(inv.price_per_ampere)]]);
    addRow([["th", "المبلغ الإجمالي"], ["td", formatIQD(inv.amount), { colspan: "3", class: "total" }]]);
    const remaining = (inv.amount || 0) - (inv.paid_amount || 0);
    addRow([["th", "المدفوع"], ["td", formatIQD(inv.paid_amount || 0)], ["th", "المتبقي"], ["td", formatIQD(remaining)]]);
    body.appendChild(table);

    body.appendChild(make(
      "p",
      { className: "meta", style: "margin-top:32px" },
      "شكراً لاستخدامكم خدماتنا. للاستفسار، يرجى التواصل مع إدارة المولدة."
    ));

    doc.close();
    win.focus();
    setTimeout(() => win.print(), 200);
  };

  const openPay = (inv) => {
    setPayForm({ invoice_id: inv.id, subscriber_id: inv.subscriber_id, amount: (inv.amount || 0) - (inv.paid_amount || 0), method: "cash" });
    setPayOpen(true);
  };
  const doPay = async () => {
    try {
      await api.post("/payments", { ...payForm, amount: Number(payForm.amount) });
      toast.success("تم تسجيل الدفعة");
      setPayOpen(false); load();
    } catch { toast.error("فشل تسجيل الدفعة"); }
  };

  return (
    <div className="space-y-6 fade-up" data-testid="invoices-page">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-mono-data text-primary">[ INVOICES ]</div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">الفواتير</h1>
          <p className="text-muted-foreground mt-1">إصدار وتتبع الفواتير الشهرية</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="control-sharp w-44" data-testid="month-input" />
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="control-sharp w-40" data-testid="invoice-filter"><SelectValue /></SelectTrigger>
            <SelectContent className="control-sharp">
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="unpaid">غير مدفوعة</SelectItem>
              <SelectItem value="partial">جزئية</SelectItem>
              <SelectItem value="paid">مدفوعة</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" className="btn-sharp" onClick={generateMonth} data-testid="generate-month-button">
            <Wand2 className="h-4 w-4 me-2" /> توليد فواتير الشهر
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="btn-sharp bg-primary hover:bg-primary/90" data-testid="add-invoice-button" onClick={() => setForm({ subscriber_id: "", month: currentMonth(), amount: "" })}>
                <Plus className="h-4 w-4 me-2" /> فاتورة جديدة
              </Button>
            </DialogTrigger>
            <DialogContent className="control-sharp">
              <DialogHeader><DialogTitle className="font-display">فاتورة جديدة</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label className="text-xs text-muted-foreground">المشترك</Label>
                  <Select value={form.subscriber_id} onValueChange={(v) => setForm({ ...form, subscriber_id: v })}>
                    <SelectTrigger className="control-sharp" data-testid="invoice-sub-select"><SelectValue placeholder="اختر مشترك" /></SelectTrigger>
                    <SelectContent className="control-sharp">
                      {subs.map((s) => <SelectItem key={s.id} value={s.id}>{s.full_name} • {s.phone}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs text-muted-foreground">الشهر</Label>
                  <Input type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} className="control-sharp" />
                </div>
                <div><Label className="text-xs text-muted-foreground">المبلغ (اختياري - سيُحسب تلقائياً من الأمبيرات)</Label>
                  <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="control-sharp" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" className="btn-sharp" onClick={() => setOpen(false)}>إلغاء</Button>
                <Button className="btn-sharp bg-primary hover:bg-primary/90" onClick={createInvoice} data-testid="save-invoice-button">إنشاء</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-card border border-border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">رقم الفاتورة</TableHead>
              <TableHead className="text-start">المشترك</TableHead>
              <TableHead className="text-start">الشهر</TableHead>
              <TableHead className="text-start">المبلغ</TableHead>
              <TableHead className="text-start">المدفوع</TableHead>
              <TableHead className="text-start">المتبقي</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">إجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-12 text-muted-foreground">لا توجد فواتير</TableCell></TableRow>}
            {items.map((inv) => {
              const remaining = (inv.amount || 0) - (inv.paid_amount || 0);
              return (
                <TableRow key={inv.id} data-testid={`invoice-row-${inv.id}`}>
                  <TableCell className="font-mono-data text-xs">{inv.id.slice(-8)}</TableCell>
                  <TableCell className="font-medium">{inv.subscriber_name}</TableCell>
                  <TableCell className="font-mono-data">{inv.month}</TableCell>
                  <TableCell className="font-mono-data">{formatIQD(inv.amount)}</TableCell>
                  <TableCell className="font-mono-data text-success">{formatIQD(inv.paid_amount || 0)}</TableCell>
                  <TableCell className={`font-mono-data ${remaining > 0 ? "text-destructive" : ""}`}>{formatIQD(remaining)}</TableCell>
                  <TableCell><span className={`tag ${STATUS[inv.status].cls}`}>{STATUS[inv.status].l}</span></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" className="btn-sharp h-8 w-8" onClick={() => printInvoice(inv)} title="طباعة"><Printer className="h-4 w-4" /></Button>
                      {inv.status !== "paid" && (
                        <Button size="sm" variant="outline" className="btn-sharp" onClick={() => openPay(inv)} data-testid={`pay-invoice-${inv.id}`}>
                          <Wallet className="h-3.5 w-3.5 me-1" /> تحصيل
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="control-sharp">
          <DialogHeader><DialogTitle className="font-display">تسجيل دفعة</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label className="text-xs text-muted-foreground">المبلغ</Label>
              <Input type="number" className="control-sharp" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} data-testid="pay-amount-input" />
            </div>
            <div><Label className="text-xs text-muted-foreground">الطريقة</Label>
              <Select value={payForm.method} onValueChange={(v) => setPayForm({ ...payForm, method: v })}>
                <SelectTrigger className="control-sharp"><SelectValue /></SelectTrigger>
                <SelectContent className="control-sharp">
                  <SelectItem value="cash">نقد</SelectItem>
                  <SelectItem value="card">بطاقة</SelectItem>
                  <SelectItem value="wallet">محفظة</SelectItem>
                  <SelectItem value="bank">تحويل بنكي</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="btn-sharp" onClick={() => setPayOpen(false)}>إلغاء</Button>
            <Button className="btn-sharp bg-primary hover:bg-primary/90" onClick={doPay} data-testid="confirm-pay-button">تأكيد الدفع</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
