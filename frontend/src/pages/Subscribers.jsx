import { useEffect, useRef, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Plus, Search, Upload, Download, Pencil, Trash2, Phone, MapPin } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/format";

const emptySub = {
  full_name: "", phone: "", area: "", address: "", line_number: "",
  amperes: 5, lat: null, lng: null, notes: "", status: "active", generator_id: "",
};

const STATUS_LABEL = { active: "نشط", inactive: "متوقف", suspended: "معلق" };

export default function Subscribers() {
  const [subs, setSubs] = useState([]);
  const [gens, setGens] = useState([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/subscribers", { params: { search: search || undefined } });
      setSubs(data);
    } catch (err) {
      console.warn("Subscribers load failed:", err?.message);
      toast.error("فشل تحميل المشتركين");
    }
  }, [search]);

  useEffect(() => {
    api.get("/generators").then(({ data }) => setGens(data)).catch((err) => {
      console.warn("Generators load failed:", err?.message);
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const onSave = async () => {
    if (!editing.full_name || !editing.phone) {
      toast.error("الاسم ورقم الهاتف مطلوبان");
      return;
    }
    const payload = { ...editing, amperes: Number(editing.amperes || 0) };
    if (!payload.generator_id) delete payload.generator_id;
    try {
      if (editing.id) {
        await api.put(`/subscribers/${editing.id}`, payload);
        toast.success("تم تعديل المشترك");
      } else {
        await api.post("/subscribers", payload);
        toast.success("تم إضافة المشترك");
      }
      setOpen(false);
      setEditing(null);
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "فشل الحفظ");
    }
  };

  const onDelete = async (id) => {
    try {
      await api.delete(`/subscribers/${id}`);
      toast.success("تم الحذف");
      load();
    } catch {
      toast.error("فشل الحذف");
    }
  };

  const onExport = async () => {
    try {
      const r = await api.get("/subscribers/export/excel", { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `subscribers_${Date.now()}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("فشل التصدير");
    }
  };

  const onImport = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const fd = new FormData();
    fd.append("file", f);
    try {
      const { data } = await api.post("/subscribers/import/excel", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(`تمت إضافة ${data.created} مشترك`);
      if (data.errors?.length) {
        toast.warning(`${data.errors.length} صف لم يُستورد`);
      }
      load();
    } catch {
      toast.error("فشل الاستيراد");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-6 fade-up" data-testid="subscribers-page">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-mono-data text-primary">[ SUBSCRIBERS ]</div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">إدارة المشتركين</h1>
          <p className="text-muted-foreground mt-1">{subs.length} مشترك مسجل في النظام</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept=".xlsx,.xls" hidden onChange={onImport} data-testid="excel-file-input" />
          <Button variant="outline" className="btn-sharp" onClick={() => fileRef.current?.click()} data-testid="import-excel-button">
            <Upload className="h-4 w-4 me-2" /> استيراد Excel
          </Button>
          <Button variant="outline" className="btn-sharp" onClick={onExport} data-testid="export-excel-button">
            <Download className="h-4 w-4 me-2" /> تصدير Excel
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button
                className="btn-sharp bg-primary hover:bg-primary/90"
                onClick={() => setEditing({ ...emptySub })}
                data-testid="add-subscriber-button"
              >
                <Plus className="h-4 w-4 me-2" /> مشترك جديد
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl control-sharp" data-testid="subscriber-dialog">
              <DialogHeader>
                <DialogTitle className="font-display">{editing?.id ? "تعديل مشترك" : "إضافة مشترك جديد"}</DialogTitle>
              </DialogHeader>
              {editing && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="الاسم الكامل *">
                    <Input value={editing.full_name} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} className="control-sharp" data-testid="sub-name-input" />
                  </Field>
                  <Field label="رقم الهاتف *">
                    <Input value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} className="control-sharp" data-testid="sub-phone-input" />
                  </Field>
                  <Field label="المنطقة">
                    <Input value={editing.area || ""} onChange={(e) => setEditing({ ...editing, area: e.target.value })} className="control-sharp" />
                  </Field>
                  <Field label="رقم الخط">
                    <Input value={editing.line_number || ""} onChange={(e) => setEditing({ ...editing, line_number: e.target.value })} className="control-sharp" />
                  </Field>
                  <Field label="الأمبيرات">
                    <Input type="number" value={editing.amperes} onChange={(e) => setEditing({ ...editing, amperes: e.target.value })} className="control-sharp" data-testid="sub-amperes-input" />
                  </Field>
                  <Field label="الحالة">
                    <Select value={editing.status} onValueChange={(v) => setEditing({ ...editing, status: v })}>
                      <SelectTrigger className="control-sharp" data-testid="sub-status-select"><SelectValue /></SelectTrigger>
                      <SelectContent className="control-sharp">
                        <SelectItem value="active">نشط</SelectItem>
                        <SelectItem value="inactive">متوقف</SelectItem>
                        <SelectItem value="suspended">معلق</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="المولدة">
                    <Select value={editing.generator_id || "none"} onValueChange={(v) => setEditing({ ...editing, generator_id: v === "none" ? "" : v })}>
                      <SelectTrigger className="control-sharp"><SelectValue placeholder="—" /></SelectTrigger>
                      <SelectContent className="control-sharp">
                        <SelectItem value="none">بدون</SelectItem>
                        {gens.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="العنوان">
                    <Input value={editing.address || ""} onChange={(e) => setEditing({ ...editing, address: e.target.value })} className="control-sharp" />
                  </Field>
                  <div className="md:col-span-2">
                    <Field label="ملاحظات">
                      <Textarea value={editing.notes || ""} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} className="control-sharp" />
                    </Field>
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" className="btn-sharp" onClick={() => setOpen(false)}>إلغاء</Button>
                <Button className="btn-sharp bg-primary hover:bg-primary/90" onClick={onSave} data-testid="save-subscriber-button">حفظ</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-card border border-border">
        <div className="p-4 border-b border-border flex items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالاسم أو الهاتف أو رقم الخط…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="control-sharp border-0 focus-visible:ring-0"
            data-testid="search-subscribers-input"
          />
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">المشترك</TableHead>
                <TableHead className="text-start">الهاتف</TableHead>
                <TableHead className="text-start">المنطقة</TableHead>
                <TableHead className="text-start">رقم الخط</TableHead>
                <TableHead className="text-start">الأمبيرات</TableHead>
                <TableHead className="text-start">الحالة</TableHead>
                <TableHead className="text-start">تاريخ الاشتراك</TableHead>
                <TableHead className="text-start">إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    لا توجد بيانات. ابدأ بإضافة مشترك جديد.
                  </TableCell>
                </TableRow>
              )}
              {subs.map((s) => (
                <TableRow key={s.id} data-testid={`subscriber-row-${s.id}`}>
                  <TableCell className="font-medium">{s.full_name}</TableCell>
                  <TableCell><span className="font-mono-data text-sm flex items-center gap-1"><Phone className="h-3 w-3" />{s.phone}</span></TableCell>
                  <TableCell>{s.area || "—"}</TableCell>
                  <TableCell className="font-mono-data text-sm">{s.line_number || "—"}</TableCell>
                  <TableCell className="font-mono-data">{s.amperes}</TableCell>
                  <TableCell>
                    <span className={`tag ${s.status === "active" ? "border-success/40 text-success" : s.status === "suspended" ? "border-warning/50 text-warning" : "text-muted-foreground"}`}>
                      <span className={`dot ${s.status === "active" ? "dot-running" : s.status === "suspended" ? "dot-maintenance" : "dot-stopped"}`} />
                      {STATUS_LABEL[s.status]}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(s.subscription_date)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" className="btn-sharp h-8 w-8" onClick={() => { setEditing(s); setOpen(true); }} data-testid={`edit-sub-${s.id}`}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="icon" variant="ghost" className="btn-sharp h-8 w-8 text-destructive" data-testid={`delete-sub-${s.id}`}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="control-sharp">
                          <AlertDialogHeader>
                            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
                            <AlertDialogDescription>سيتم حذف المشترك بشكل دائم. هل تريد المتابعة؟</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="btn-sharp">إلغاء</AlertDialogCancel>
                            <AlertDialogAction className="btn-sharp bg-destructive hover:bg-destructive/90" onClick={() => onDelete(s.id)}>حذف</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}

const Field = ({ label, children }) => (
  <div className="space-y-1.5">
    <Label className="text-xs text-muted-foreground">{label}</Label>
    {children}
  </div>
);
