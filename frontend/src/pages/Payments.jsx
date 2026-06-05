import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatIQD, formatDateTime } from "@/lib/format";
import { toast } from "sonner";

const METHOD = { cash: "نقد", card: "بطاقة", wallet: "محفظة", bank: "بنكي" };

export default function Payments() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    let cancelled = false;
    api.get("/payments").then(({ data }) => {
      if (!cancelled) setItems(data);
    }).catch((err) => {
      console.warn("Payments load failed:", err?.message);
      if (!cancelled) toast.error("فشل تحميل المدفوعات");
    });
    return () => { cancelled = true; };
  }, []);

  const total = items.reduce((s, p) => s + Number(p.amount || 0), 0);

  return (
    <div className="space-y-6 fade-up" data-testid="payments-page">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-mono-data text-primary">[ PAYMENTS ]</div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">المدفوعات</h1>
          <p className="text-muted-foreground mt-1">{items.length} عملية • مجموع: <span className="font-mono-data text-foreground">{formatIQD(total)}</span></p>
        </div>
      </div>

      <div className="bg-card border border-border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">المشترك</TableHead>
              <TableHead className="text-start">المبلغ</TableHead>
              <TableHead className="text-start">الطريقة</TableHead>
              <TableHead className="text-start">الجابي</TableHead>
              <TableHead className="text-start">ملاحظة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">لا توجد مدفوعات</TableCell></TableRow>}
            {items.map((p) => (
              <TableRow key={p.id} data-testid={`payment-row-${p.id}`}>
                <TableCell className="font-mono-data text-xs">{formatDateTime(p.created_at)}</TableCell>
                <TableCell className="font-medium">{p.subscriber_name}</TableCell>
                <TableCell className="font-mono-data text-success font-bold">{formatIQD(p.amount)}</TableCell>
                <TableCell><span className="tag">{METHOD[p.method] || p.method}</span></TableCell>
                <TableCell className="text-sm">{p.collector || "—"}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{p.note || "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
