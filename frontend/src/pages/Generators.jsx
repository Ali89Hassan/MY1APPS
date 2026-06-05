import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Zap, Fuel, Clock, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { formatIQD, formatNumber } from "@/lib/format";

const empty = {
  name: "", model: "", capacity_kva: 250, area: "", status: "running",
  fuel_liters: 0, runtime_hours: 0, price_per_ampere: 15000, notes: "",
};

const STATUS = { running: "تشغيل", stopped: "متوقفة", maintenance: "صيانة" };

export default function Generators() {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const { data } = await api.get("/generators");
    setItems(data);
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!editing.name) return toast.error("اسم المولدة مطلوب");
    const p = {
      ...editing,
      capacity_kva: Number(editing.capacity_kva || 0),
      fuel_liters: Number(editing.fuel_liters || 0),
      runtime_hours: Number(editing.runtime_hours || 0),
      price_per_ampere: Number(editing.price_per_ampere || 0),
    };
    try {
      if (editing.id) await api.put(`/generators/${editing.id}`, p);
      else await api.post("/generators", p);
      toast.success("تم الحفظ");
      setOpen(false); setEditing(null); load();
    } catch { toast.error("فشل الحفظ"); }
  };

  const del = async (id) => {
    if (!window.confirm("حذف المولدة؟")) return;
    await api.delete(`/generators/${id}`); toast.success("تم الحذف"); load();
  };

  return (
    <div className="space-y-6 fade-up" data-testid="generators-page">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-mono-data text-primary">[ GENERATORS ]</div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">إدارة المولدات</h1>
          <p className="text-muted-foreground mt-1">{items.length} مولدة مسجلة</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="btn-sharp bg-primary hover:bg-primary/90" onClick={() => setEditing({ ...empty })} data-testid="add-generator-button">
              <Plus className="h-4 w-4 me-2" /> مولدة جديدة
            </Button>
          </DialogTrigger>
          <DialogContent className="control-sharp max-w-2xl">
            <DialogHeader><DialogTitle className="font-display">{editing?.id ? "تعديل مولدة" : "مولدة جديدة"}</DialogTitle></DialogHeader>
            {editing && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="الاسم *"><Input className="control-sharp" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} data-testid="gen-name-input" /></Field>
                <Field label="الموديل"><Input className="control-sharp" value={editing.model || ""} onChange={(e) => setEditing({ ...editing, model: e.target.value })} /></Field>
                <Field label="السعة (kVA)"><Input className="control-sharp" type="number" value={editing.capacity_kva} onChange={(e) => setEditing({ ...editing, capacity_kva: e.target.value })} /></Field>
                <Field label="المنطقة"><Input className="control-sharp" value={editing.area || ""} onChange={(e) => setEditing({ ...editing, area: e.target.value })} /></Field>
                <Field label="الحالة">
                  <Select value={editing.status} onValueChange={(v) => setEditing({ ...editing, status: v })}>
                    <SelectTrigger className="control-sharp"><SelectValue /></SelectTrigger>
                    <SelectContent className="control-sharp">
                      <SelectItem value="running">تشغيل</SelectItem>
                      <SelectItem value="stopped">متوقفة</SelectItem>
                      <SelectItem value="maintenance">صيانة</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="الوقود (لتر)"><Input className="control-sharp" type="number" value={editing.fuel_liters} onChange={(e) => setEditing({ ...editing, fuel_liters: e.target.value })} /></Field>
                <Field label="ساعات التشغيل"><Input className="control-sharp" type="number" value={editing.runtime_hours} onChange={(e) => setEditing({ ...editing, runtime_hours: e.target.value })} /></Field>
                <Field label="سعر الأمبير (د.ع)"><Input className="control-sharp" type="number" value={editing.price_per_ampere} onChange={(e) => setEditing({ ...editing, price_per_ampere: e.target.value })} /></Field>
                <div className="md:col-span-2"><Field label="ملاحظات"><Textarea className="control-sharp" value={editing.notes || ""} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></Field></div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" className="btn-sharp" onClick={() => setOpen(false)}>إلغاء</Button>
              <Button className="btn-sharp bg-primary hover:bg-primary/90" onClick={save} data-testid="save-generator-button">حفظ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((g) => (
          <div key={g.id} className="bg-card border border-border p-6 relative" data-testid={`gen-card-${g.id}`}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-secondary grid place-items-center"><Zap className="h-5 w-5 text-primary" /></div>
                <div>
                  <h3 className="font-display font-bold text-lg leading-tight">{g.name}</h3>
                  <div className="text-xs text-muted-foreground">{g.model || "—"} • {g.area || "—"}</div>
                </div>
              </div>
              <span className={`tag ${g.status === "running" ? "border-success/40 text-success" : g.status === "maintenance" ? "border-warning/50 text-warning" : ""}`}>
                <span className={`dot dot-${g.status}`} /> {STATUS[g.status]}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 my-4 py-4 border-y border-border">
              <Metric label="السعة" value={`${g.capacity_kva}`} unit="kVA" />
              <Metric label="الوقود" value={formatNumber(g.fuel_liters)} unit="لتر" icon={Fuel} />
              <Metric label="التشغيل" value={formatNumber(g.runtime_hours)} unit="ساعة" icon={Clock} />
            </div>
            <div className="text-xs text-muted-foreground">سعر الأمبير: <span className="font-mono-data text-foreground">{formatIQD(g.price_per_ampere)}</span></div>
            <div className="flex items-center gap-1 absolute top-4 end-4">
              <Button size="icon" variant="ghost" className="btn-sharp h-7 w-7" onClick={() => { setEditing(g); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
              <Button size="icon" variant="ghost" className="btn-sharp h-7 w-7 text-destructive" onClick={() => del(g.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const Field = ({ label, children }) => (
  <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">{label}</Label>{children}</div>
);
const Metric = ({ label, value, unit, icon: Icon }) => (
  <div>
    <div className="text-xs text-muted-foreground flex items-center gap-1">{Icon && <Icon className="h-3 w-3" />} {label}</div>
    <div className="font-mono-data font-bold text-lg leading-none mt-1">{value}<span className="text-xs text-muted-foreground ms-1">{unit}</span></div>
  </div>
);
