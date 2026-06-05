import { useEffect, useState, useMemo } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { formatIQD, formatNumber } from "@/lib/format";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line,
} from "recharts";
import { Download, TrendingUp, TrendingDown, AlertCircle, Fuel } from "lucide-react";
import { toast } from "sonner";

const TOOLTIP_STYLE = { background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 0 };
const TICK = { fill: "hsl(var(--muted-foreground))", fontSize: 11 };
const DOT = { fill: "hsl(var(--primary))" };

export default function Reports() {
  const [stats, setStats] = useState(null);
  const [pays, setPays] = useState([]);
  const [invs, setInvs] = useState([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get("/dashboard/stats"),
      api.get("/payments"),
      api.get("/invoices"),
    ]).then(([s, p, i]) => {
      if (cancelled) return;
      setStats(s.data); setPays(p.data); setInvs(i.data);
    }).catch((err) => {
      console.warn("Reports load failed:", err?.message);
      if (!cancelled) toast.error("فشل تحميل التقارير");
    });
    return () => { cancelled = true; };
  }, []);

  const exportSubs = async () => {
    try {
      const r = await api.get("/subscribers/export/excel", { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement("a"); a.href = url; a.download = "subscribers.xlsx"; a.click();
    } catch (err) {
      console.warn("Export failed:", err?.message);
      toast.error("فشل التصدير");
    }
  };

  const debtChart = useMemo(() => {
    const map = {};
    invs.forEach((i) => {
      const remaining = (i.amount || 0) - (i.paid_amount || 0);
      if (remaining > 0) map[i.month] = (map[i.month] || 0) + remaining;
    });
    return Object.entries(map).map(([m, v]) => ({ month: m, value: v })).sort((a, b) => a.month.localeCompare(b.month));
  }, [invs]);

  if (!stats) return <div className="text-muted-foreground">جاري التحميل…</div>;

  return (
    <div className="space-y-6 fade-up" data-testid="reports-page">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-mono-data text-primary">[ REPORTS_HUB ]</div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">التقارير</h1>
          <p className="text-muted-foreground mt-1">تحليلات مالية وتشغيلية متقدمة</p>
        </div>
        <Button variant="outline" className="btn-sharp" onClick={exportSubs} data-testid="export-report-button">
          <Download className="h-4 w-4 me-2" /> تصدير المشتركين (Excel)
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card icon={TrendingUp} label="إيراد سنوي" value={formatIQD(stats.revenue_year)} color="text-success" />
        <Card icon={TrendingDown} label="ديون متراكمة" value={formatIQD(stats.overdue_debts)} color="text-destructive" />
        <Card icon={Fuel} label="استهلاك شهري" value={`${formatNumber(stats.fuel_consumed_month)} لتر`} />
        <Card icon={AlertCircle} label="أعطال مفتوحة" value={formatNumber(stats.open_faults)} color="text-warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-border p-6">
          <h3 className="font-display font-bold text-lg mb-4">الإيرادات اليومية - آخر 7 أيام</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={stats.revenue_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={TICK} reversed />
              <YAxis tick={TICK} orientation="right" />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => formatIQD(v)} />
              <Line dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={2} dot={DOT} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card border border-border p-6">
          <h3 className="font-display font-bold text-lg mb-4">الديون حسب الشهر</h3>
          {debtChart.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={debtChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={TICK} reversed />
                <YAxis tick={TICK} orientation="right" />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => formatIQD(v)} />
                <Bar dataKey="value" fill="hsl(var(--destructive))" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] grid place-items-center text-muted-foreground">لا توجد ديون</div>
          )}
        </div>
      </div>

      <div className="bg-card border border-border p-6">
        <h3 className="font-display font-bold text-lg mb-4">ملخص مالي</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Row label="إجمالي المدفوعات (الكل)" value={formatIQD(pays.reduce((s, p) => s + Number(p.amount || 0), 0))} />
          <Row label="عدد الفواتير" value={formatNumber(invs.length)} />
          <Row label="نسبة التحصيل" value={`${invs.length ? Math.round((invs.filter((i) => i.status === "paid").length / invs.length) * 100) : 0}%`} />
        </div>
      </div>
    </div>
  );
}

const Card = ({ icon: Icon, label, value, color }) => (
  <div className="kpi-card">
    <Icon className={`h-5 w-5 ${color || "text-primary"}`} />
    <div className="text-xs text-muted-foreground mt-3">{label}</div>
    <div className="font-mono-data text-2xl font-bold mt-1">{value}</div>
  </div>
);

const Row = ({ label, value }) => (
  <div>
    <div className="text-xs text-muted-foreground">{label}</div>
    <div className="font-mono-data text-2xl font-bold mt-1">{value}</div>
  </div>
);
