import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Fuel as FuelIcon } from "lucide-react";
import { toast } from "sonner";
import { formatIQD, formatDateTime, formatNumber } from "@/lib/format";

export default function Fuel() {
  const [items, setItems] = useState([]);
  const [gens, setGens] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ generator_id: "", type: "purchase", liters: 0, price_per_liter: 0, note: "" });

  const load = useCallback(async () => { const { data } = await api.get("/fuel"); setItems(data); }, []);
  useEffect(() => { load(); api.get("/generators").then(({ data }) => setGens(data)); }, [load]);

  const save = async () => {
    if (!form.generator_id || !form.liters) return toast.error("املأ الحقول المطلوبة");
    try {
      await api.post("/fuel", {
        generator_id: form.generator_id,
        type: form.type,
        liters: Number(form.liters),
        price_per_liter: Number(form.price_per_liter || 0),
        note: form.note,
      });
      toast.success("تم التسجيل"); setOpen(false); load();
    } catch { toast.error("فشل التسجيل"); }
  };

  const totalPurchased = items.filter((f) => f.type === "purchase").reduce((s, f) => s + Number(f.liters || 0), 0);
  const totalConsumed = items.filter((f) => f.type === "consumption").reduce((s, f) => s + Number(f.liters || 0), 0);
  const totalCost = items.filter((f) => f.type === "purchase").reduce((s, f) => s + Number(f.total_cost || 0), 0);

  return (
    <div className="space-y-6 fade-up" data-testid="fuel-page">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-mono-data text-primary">[ FUEL_OPS ]</div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">إدارة الوقود</h1>
          <p className="text-muted-foreground mt-1">سجل المشتريات والاستهلاك</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="btn-sharp bg-primary hover:bg-primary/90" data-testid="add-fuel-button"><Plus className="h-4 w-4 me-2" />تسجيل حركة</Button>
          </DialogTrigger>
          <DialogContent className="control-sharp">
            <DialogHeader><DialogTitle className="font-display">تسجيل حركة وقود</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label className="text-xs text-muted-foreground">المولدة</Label>
                <Select value={form.generator_id} onValueChange={(v) => setForm({ ...form, generator_id: v })}>
                  <SelectTrigger className="control-sharp" data-testid="fuel-gen-select"><SelectValue placeholder="اختر" /></SelectTrigger>
                  <SelectContent className="control-sharp">{gens.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs text-muted-foreground">النوع</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="control-sharp"><SelectValue /></SelectTrigger>
                  <SelectContent className="control-sharp"><SelectItem value="purchase">شراء</SelectItem><SelectItem value="consumption">استهلاك</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs text-muted-foreground">اللترات</Label><Input type="number" className="control-sharp" value={form.liters} onChange={(e) => setForm({ ...form, liters: e.target.value })} data-testid="fuel-liters-input" /></div>
                <div><Label className="text-xs text-muted-foreground">سعر اللتر</Label><Input type="number" className="control-sharp" value={form.price_per_liter} onChange={(e) => setForm({ ...form, price_per_liter: e.target.value })} /></div>
              </div>
              <div><Label className="text-xs text-muted-foreground">ملاحظة</Label><Input className="control-sharp" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" className="btn-sharp" onClick={() => setOpen(false)}>إلغاء</Button>
              <Button className="btn-sharp bg-primary hover:bg-primary/90" onClick={save} data-testid="save-fuel-button">حفظ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Stat label="إجمالي المشتريات" value={`${formatNumber(totalPurchased)} لتر`} />
        <Stat label="إجمالي الاستهلاك" value={`${formatNumber(totalConsumed)} لتر`} />
        <Stat label="تكلفة المشتريات" value={formatIQD(totalCost)} />
      </div>

      <div className="bg-card border border-border overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead className="text-start">التاريخ</TableHead>
            <TableHead className="text-start">المولدة</TableHead>
            <TableHead className="text-start">النوع</TableHead>
            <TableHead className="text-start">اللترات</TableHead>
            <TableHead className="text-start">سعر اللتر</TableHead>
            <TableHead className="text-start">الإجمالي</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {items.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">لا توجد حركات</TableCell></TableRow>}
            {items.map((f) => {
              const g = gens.find((x) => x.id === f.generator_id);
              return (
                <TableRow key={f.id} data-testid={`fuel-row-${f.id}`}>
                  <TableCell className="text-xs">{formatDateTime(f.created_at)}</TableCell>
                  <TableCell>{g?.name || "—"}</TableCell>
                  <TableCell><span className={`tag ${f.type === "purchase" ? "border-success/50 text-success" : "border-warning/50 text-warning"}`}>{f.type === "purchase" ? "شراء" : "استهلاك"}</span></TableCell>
                  <TableCell className="font-mono-data">{formatNumber(f.liters)}</TableCell>
                  <TableCell className="font-mono-data">{f.price_per_liter ? formatIQD(f.price_per_liter) : "—"}</TableCell>
                  <TableCell className="font-mono-data">{f.total_cost ? formatIQD(f.total_cost) : "—"}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

const Stat = ({ label, value }) => (
  <div className="kpi-card">
    <div className="flex items-center gap-3">
      <FuelIcon className="h-5 w-5 text-primary" />
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="font-mono-data text-2xl font-bold mt-1">{value}</div>
      </div>
    </div>
  </div>
);
