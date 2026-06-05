import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, MessageSquareWarning } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/format";

const STATUS = { open: "مفتوحة", in_progress: "قيد المعالجة", resolved: "منتهية" };

export default function Complaints() {
  const [items, setItems] = useState([]);
  const [subs, setSubs] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ subscriber_id: "", subject: "", body: "" });

  const load = useCallback(async () => { const { data } = await api.get("/complaints"); setItems(data); }, []);
  useEffect(() => { load(); api.get("/subscribers").then(({ data }) => setSubs(data)); }, [load]);

  const save = async () => {
    if (!form.subscriber_id || !form.subject) return toast.error("املأ الحقول");
    try { await api.post("/complaints", form); toast.success("تم التسجيل"); setOpen(false); load(); }
    catch { toast.error("فشل التسجيل"); }
  };

  return (
    <div className="space-y-6 fade-up" data-testid="complaints-page">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-mono-data text-primary">[ COMPLAINTS ]</div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">الشكاوى</h1>
          <p className="text-muted-foreground mt-1">{items.length} شكوى مسجلة</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="btn-sharp bg-primary hover:bg-primary/90"><Plus className="h-4 w-4 me-2" />شكوى جديدة</Button></DialogTrigger>
          <DialogContent className="control-sharp">
            <DialogHeader><DialogTitle className="font-display">تقديم شكوى</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label className="text-xs text-muted-foreground">المشترك</Label>
                <Select value={form.subscriber_id} onValueChange={(v) => setForm({ ...form, subscriber_id: v })}>
                  <SelectTrigger className="control-sharp"><SelectValue placeholder="اختر" /></SelectTrigger>
                  <SelectContent className="control-sharp">{subs.map((s) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs text-muted-foreground">العنوان</Label><Input className="control-sharp" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
              <div><Label className="text-xs text-muted-foreground">التفاصيل</Label><Textarea className="control-sharp" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
            </div>
            <DialogFooter><Button variant="outline" className="btn-sharp" onClick={() => setOpen(false)}>إلغاء</Button><Button className="btn-sharp bg-primary hover:bg-primary/90" onClick={save}>تسجيل</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card border border-border overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead className="text-start">التاريخ</TableHead>
            <TableHead className="text-start">المشترك</TableHead>
            <TableHead className="text-start">العنوان</TableHead>
            <TableHead className="text-start">التفاصيل</TableHead>
            <TableHead className="text-start">الحالة</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {items.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground">لا توجد شكاوى</TableCell></TableRow>}
            {items.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="text-xs">{formatDateTime(c.created_at)}</TableCell>
                <TableCell>{c.subscriber_name}</TableCell>
                <TableCell><div className="flex items-center gap-2"><MessageSquareWarning className="h-4 w-4 text-primary" /> {c.subject}</div></TableCell>
                <TableCell className="text-sm text-muted-foreground">{c.body}</TableCell>
                <TableCell><span className="tag">{STATUS[c.status]}</span></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
