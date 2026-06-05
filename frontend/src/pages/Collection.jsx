import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Wallet, Eraser, CheckCircle2, Phone, MapPin } from "lucide-react";
import { toast } from "sonner";
import { formatIQD } from "@/lib/format";

export default function Collection() {
  const [subs, setSubs] = useState([]);
  const [areas, setAreas] = useState([]);
  const [area, setArea] = useState("all");
  const [invoices, setInvoices] = useState({});
  const [picked, setPicked] = useState(null);
  const [open, setOpen] = useState(false);
  const [pay, setPay] = useState({ amount: 0, method: "cash", note: "" });
  const sigRef = useRef(null);
  const drawing = useRef(false);

  useEffect(() => {
    let cancelled = false;
    api.get("/subscribers").then(({ data }) => {
      if (cancelled) return;
      setSubs(data);
      const a = Array.from(new Set(data.map((s) => s.area).filter(Boolean)));
      setAreas(a);
    }).catch((err) => console.warn("Subscribers load failed:", err?.message));
    api.get("/invoices", { params: { status: "unpaid" } }).then(({ data }) => {
      if (cancelled) return;
      const m = {};
      data.forEach((i) => {
        if (!m[i.subscriber_id]) m[i.subscriber_id] = [];
        m[i.subscriber_id].push(i);
      });
      setInvoices(m);
    }).catch((err) => console.warn("Invoices load failed:", err?.message));
    return () => { cancelled = true; };
  }, []);

  const filtered = subs.filter((s) => area === "all" || s.area === area);

  const startCollect = (sub) => {
    setPicked(sub);
    const due = (invoices[sub.id] || []).reduce((s, i) => s + ((i.amount || 0) - (i.paid_amount || 0)), 0);
    setPay({ amount: due, method: "cash", note: "" });
    setOpen(true);
    setTimeout(() => { if (sigRef.current) initCanvas(); }, 100);
  };

  const initCanvas = () => {
    const c = sigRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
  };

  const onPointer = (e, type) => {
    const c = sigRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
    const ctx = c.getContext("2d");
    if (type === "down") { drawing.current = true; ctx.beginPath(); ctx.moveTo(x, y); }
    else if (type === "move" && drawing.current) { ctx.lineTo(x, y); ctx.stroke(); }
    else if (type === "up") { drawing.current = false; }
  };

  const clearSig = () => { initCanvas(); };

  const confirm = async () => {
    if (!pay.amount || pay.amount <= 0) return toast.error("أدخل مبلغاً صحيحاً");
    const sig = sigRef.current?.toDataURL("image/png") || null;
    try {
      // pay against the oldest unpaid invoice if any
      const inv = (invoices[picked.id] || [])[0];
      await api.post("/payments", {
        subscriber_id: picked.id,
        invoice_id: inv?.id,
        amount: Number(pay.amount),
        method: pay.method,
        note: pay.note,
        signature: sig,
      });
      toast.success("تم تسجيل التحصيل");
      setOpen(false);
    } catch { toast.error("فشل التسجيل"); }
  };

  return (
    <div className="space-y-6 fade-up" data-testid="collection-page">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-mono-data text-primary">[ FIELD_COLLECTION ]</div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">الجباية الميدانية</h1>
          <p className="text-muted-foreground mt-1">تحصيل الدفعات من المشتركين مع توقيع إلكتروني</p>
        </div>
        <Select value={area} onValueChange={setArea}>
          <SelectTrigger className="control-sharp w-56" data-testid="collection-area-filter"><SelectValue /></SelectTrigger>
          <SelectContent className="control-sharp">
            <SelectItem value="all">جميع المناطق</SelectItem>
            {areas.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((s) => {
          const due = (invoices[s.id] || []).reduce((sum, i) => sum + ((i.amount || 0) - (i.paid_amount || 0)), 0);
          return (
            <div key={s.id} className="bg-card border border-border p-5" data-testid={`collect-card-${s.id}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-display font-bold text-lg">{s.full_name}</h3>
                  <div className="text-xs text-muted-foreground flex items-center gap-3 mt-1">
                    <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {s.phone}</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {s.area || "—"}</span>
                  </div>
                </div>
                <div className="text-end">
                  <div className="text-xs text-muted-foreground">مستحق</div>
                  <div className={`font-mono-data font-bold ${due > 0 ? "text-destructive" : "text-success"}`}>{formatIQD(due)}</div>
                </div>
              </div>
              <Button className="btn-sharp w-full bg-foreground text-background hover:bg-foreground/90" onClick={() => startCollect(s)} disabled={due <= 0} data-testid={`collect-btn-${s.id}`}>
                <Wallet className="h-4 w-4 me-2" /> {due > 0 ? "تحصيل الآن" : "لا توجد مستحقات"}
              </Button>
            </div>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="control-sharp max-w-lg">
          <DialogHeader><DialogTitle className="font-display">تحصيل من {picked?.full_name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label className="text-xs text-muted-foreground">المبلغ المُحصّل (د.ع)</Label>
              <Input type="number" className="control-sharp" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} data-testid="collect-amount-input" />
            </div>
            <div><Label className="text-xs text-muted-foreground">طريقة الدفع</Label>
              <Select value={pay.method} onValueChange={(v) => setPay({ ...pay, method: v })}>
                <SelectTrigger className="control-sharp"><SelectValue /></SelectTrigger>
                <SelectContent className="control-sharp">
                  <SelectItem value="cash">نقد</SelectItem>
                  <SelectItem value="card">بطاقة</SelectItem>
                  <SelectItem value="wallet">محفظة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs text-muted-foreground">توقيع المشترك</Label>
                <Button size="sm" variant="ghost" className="btn-sharp h-7" onClick={clearSig}><Eraser className="h-3 w-3 me-1" /> مسح</Button>
              </div>
              <canvas
                ref={sigRef}
                width={460}
                height={140}
                className="w-full border border-border bg-white touch-none"
                onMouseDown={(e) => onPointer(e, "down")}
                onMouseMove={(e) => onPointer(e, "move")}
                onMouseUp={(e) => onPointer(e, "up")}
                onMouseLeave={(e) => onPointer(e, "up")}
                onTouchStart={(e) => onPointer(e, "down")}
                onTouchMove={(e) => onPointer(e, "move")}
                onTouchEnd={(e) => onPointer(e, "up")}
                data-testid="signature-canvas"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="btn-sharp" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button className="btn-sharp bg-primary hover:bg-primary/90" onClick={confirm} data-testid="confirm-collection-button">
              <CheckCircle2 className="h-4 w-4 me-2" /> تأكيد
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
