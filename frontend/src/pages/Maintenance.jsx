import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Wrench, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime, formatIQD } from "@/lib/format";

const SEVERITY = { low: "منخفضة", medium: "متوسطة", high: "عالية", critical: "حرجة" };
const STATUS = { open: "مفتوحة", in_progress: "قيد المعالجة", resolved: "منتهية" };

const empty = { title: "", description: "", generator_id: "", subscriber_id: "", technician: "", severity: "medium", status: "open", cost: 0 };

export default function Maintenance() {
  const [items, setItems] = useState([]);
  const [gens, setGens] = useState([]);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => { const { data } = await api.get("/faults"); setItems(data); }, []);
  useEffect(() => { load(); api.get("/generators").then(({ data }) => setGens(data)); }, [load]);

  const save = async () => {
    if (!editing.title) return toast.error("العنوان مطلوب");
    const p = { ...editing, cost: Number(editing.cost || 0) };
    if (!p.generator_id) delete p.generator_id;
    if (!p.subscriber_id) delete p.subscriber_id;
    try {
      if (editing.id) await api.put(`/faults/${editing.id}`, p);
      else await api.post("/faults", p);
      toast.success("تم الحفظ"); setOpen(false); load();
    } catch { toast.error("فشل الحفظ"); }
  };

  const del = async (id) => { await api.delete(`/faults/${id}`); load(); };

  return (
    <div className="space-y-6 fade-up" data-testid="maintenance-page">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-mono-data text-primary">[ MAINTENANCE_LOG ]</div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">الصيانة والأعطال</h1>
          <p className="text-muted-foreground mt-1">{items.length} عطل مسجل</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="btn-sharp bg-primary hover:bg-primary/90" onClick={() => setEditing({ ...empty })} data-testid="add-fault-button">
              <Plus className="h-4 w-4 me-2" /> عطل جديد
            </Button>
          </DialogTrigger>
          <DialogContent className="control-sharp max-w-xl">
            <DialogHeader><DialogTitle className="font-display">{editing?.id ? "تعديل" : "تسجيل عطل"}</DialogTitle></DialogHeader>
            {editing && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2"><Label className="text-xs text-muted-foreground">العنوان *</Label><Input className="control-sharp" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} data-testid="fault-title-input" /></div>
                <div className="md:col-span-2"><Label className="text-xs text-muted-foreground">الوصف</Label><Textarea className="control-sharp" value={editing.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
                <div><Label className="text-xs text-muted-foreground">المولدة</Label>
                  <Select value={editing.generator_id || "none"} onValueChange={(v) => setEditing({ ...editing, generator_id: v === "none" ? "" : v })}>
                    <SelectTrigger className="control-sharp"><SelectValue placeholder="—" /></SelectTrigger>
                    <SelectContent className="control-sharp"><SelectItem value="none">بدون</SelectItem>{gens.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs text-muted-foreground">الفني</Label><Input className="control-sharp" value={editing.technician || ""} onChange={(e) => setEditing({ ...editing, technician: e.target.value })} /></div>
                <div><Label className="text-xs text-muted-foreground">الخطورة</Label>
                  <Select value={editing.severity} onValueChange={(v) => setEditing({ ...editing, severity: v })}>
                    <SelectTrigger className="control-sharp"><SelectValue /></SelectTrigger>
                    <SelectContent className="control-sharp">
                      <SelectItem value="low">منخفضة</SelectItem><SelectItem value="medium">متوسطة</SelectItem>
                      <SelectItem value="high">عالية</SelectItem><SelectItem value="critical">حرجة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs text-muted-foreground">الحالة</Label>
                  <Select value={editing.status} onValueChange={(v) => setEditing({ ...editing, status: v })}>
                    <SelectTrigger className="control-sharp"><SelectValue /></SelectTrigger>
                    <SelectContent className="control-sharp">
                      <SelectItem value="open">مفتوحة</SelectItem><SelectItem value="in_progress">قيد المعالجة</SelectItem><SelectItem value="resolved">منتهية</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs text-muted-foreground">التكلفة (د.ع)</Label><Input type="number" className="control-sharp" value={editing.cost} onChange={(e) => setEditing({ ...editing, cost: e.target.value })} /></div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" className="btn-sharp" onClick={() => setOpen(false)}>إلغاء</Button>
              <Button className="btn-sharp bg-primary hover:bg-primary/90" onClick={save} data-testid="save-fault-button">حفظ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card border border-border overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead className="text-start">العطل</TableHead>
            <TableHead className="text-start">الخطورة</TableHead>
            <TableHead className="text-start">الحالة</TableHead>
            <TableHead className="text-start">الفني</TableHead>
            <TableHead className="text-start">التكلفة</TableHead>
            <TableHead className="text-start">التاريخ</TableHead>
            <TableHead className="text-start"></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {items.length === 0 && <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">لا توجد أعطال</TableCell></TableRow>}
            {items.map((f) => (
              <TableRow key={f.id} data-testid={`fault-row-${f.id}`}>
                <TableCell><div className="font-medium flex items-center gap-2"><Wrench className="h-3.5 w-3.5 text-primary" />{f.title}</div>{f.description && <div className="text-xs text-muted-foreground mt-1">{f.description}</div>}</TableCell>
                <TableCell><span className={`tag ${f.severity === "critical" || f.severity === "high" ? "border-destructive/50 text-destructive" : f.severity === "medium" ? "border-warning/50 text-warning" : ""}`}>{SEVERITY[f.severity]}</span></TableCell>
                <TableCell><span className={`tag ${f.status === "resolved" ? "border-success/50 text-success" : ""}`}>{STATUS[f.status]}</span></TableCell>
                <TableCell>{f.technician || "—"}</TableCell>
                <TableCell className="font-mono-data">{formatIQD(f.cost)}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDateTime(f.created_at)}</TableCell>
                <TableCell><Button size="icon" variant="ghost" className="btn-sharp h-8 w-8 text-destructive" onClick={() => del(f.id)}><Trash2 className="h-4 w-4" /></Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
