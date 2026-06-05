import { useEffect, useState, useMemo } from "react";
import { api } from "@/lib/api";
import { formatIQD, formatNumber } from "@/lib/format";
import {
  Users, UserCheck, TrendingUp, AlertCircle, Fuel, Zap, Wrench,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const SKELETON_IDS = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"];

const TOOLTIP_STYLE = {
  background: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 0,
};
const X_TICK = { fill: "hsl(var(--muted-foreground))", fontSize: 11 };
const Y_TICK = { fill: "hsl(var(--muted-foreground))", fontSize: 11 };

const KPI = ({ icon: Icon, label, value, hint, accent, testId }) => (
  <div className="kpi-card" data-testid={testId}>
    <div className="flex items-start justify-between">
      <div>
        <div className="text-xs text-muted-foreground font-display">{label}</div>
        <div className="mt-2 font-mono-data text-3xl font-bold leading-none">{value}</div>
        {hint && <div className="text-xs text-muted-foreground mt-2">{hint}</div>}
      </div>
      <div className={`w-10 h-10 grid place-items-center bg-secondary ${accent || ""}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  </div>
);

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get("/dashboard/stats");
        if (!cancelled) setStats(data);
      } catch (err) {
        if (!cancelled) toast.error("فشل تحميل لوحة التحكم");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const genData = useMemo(() => ([
    { name: "تشغيل", value: stats?.generators?.running || 0, color: "hsl(var(--success))" },
    { name: "متوقفة", value: stats?.generators?.stopped || 0, color: "hsl(var(--muted-foreground))" },
    { name: "صيانة", value: stats?.generators?.maintenance || 0, color: "hsl(var(--warning))" },
  ]), [stats]);

  const revenueBreakdown = useMemo(() => ([
    { period: "اليوم", amount: stats?.revenue_today || 0 },
    { period: "الشهر", amount: stats?.revenue_month || 0 },
    { period: "السنة", amount: stats?.revenue_year || 0 },
  ]), [stats]);

  if (!stats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {SKELETON_IDS.map((id) => (
          <Skeleton key={id} className="h-32 control-sharp" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-up" data-testid="dashboard-page">
      <div>
        <div className="text-xs font-mono-data text-primary">[ LIVE_OVERVIEW ]</div>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">لوحة التحكم الرئيسية</h1>
        <p className="text-muted-foreground mt-1">نظرة شاملة على عمليات المولدات والإيرادات والمشتركين.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPI icon={Users} label="إجمالي المشتركين" value={formatNumber(stats.total_subscribers)}
             hint={`نشط: ${stats.active_subscribers} / متوقف: ${stats.inactive_subscribers}`} testId="kpi-subscribers" />
        <KPI icon={UserCheck} label="مشتركين نشطين" value={formatNumber(stats.active_subscribers)} testId="kpi-active" />
        <KPI icon={TrendingUp} label="إيرادات اليوم" value={formatIQD(stats.revenue_today)} testId="kpi-revenue-today" />
        <KPI icon={TrendingUp} label="إيرادات الشهر" value={formatIQD(stats.revenue_month)} testId="kpi-revenue-month" />
        <KPI icon={AlertCircle} label="الديون المتأخرة" value={formatIQD(stats.overdue_debts)} testId="kpi-debts" />
        <KPI icon={Fuel} label="استهلاك الوقود (شهر)" value={`${formatNumber(stats.fuel_consumed_month)} لتر`}
             hint={`مشترى: ${formatNumber(stats.fuel_purchased_month)} لتر`} testId="kpi-fuel" />
        <KPI icon={Zap} label="مولدات تعمل" value={formatNumber(stats.generators?.running || 0)} testId="kpi-gens-running" />
        <KPI icon={Wrench} label="أعطال مفتوحة" value={formatNumber(stats.open_faults)} testId="kpi-open-faults" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-card border border-border p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-display font-bold text-lg">إيرادات آخر 7 أيام</h3>
              <p className="text-xs text-muted-foreground">مجموع المدفوعات اليومية بالدينار العراقي</p>
            </div>
            <span className="tag font-mono-data">REVENUE_7D</span>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={stats.revenue_trend}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={X_TICK} reversed />
              <YAxis tick={Y_TICK} orientation="right" />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [formatIQD(v), "الإيراد"]} />
              <Area type="monotone" dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card border border-border p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-display font-bold text-lg">حالة المولدات</h3>
              <p className="text-xs text-muted-foreground">توزيع التشغيل الحالي</p>
            </div>
            <span className="tag font-mono-data">GEN_STATUS</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={genData} dataKey="value" innerRadius={50} outerRadius={80} paddingAngle={2}>
                {genData.map((d) => <Cell key={d.name} fill={d.color} stroke="hsl(var(--background))" />)}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            {genData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3" style={{ background: d.color }} />
                  <span>{d.name}</span>
                </div>
                <span className="font-mono-data font-bold">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-card border border-border p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display font-bold text-lg">مقارنة الإيرادات</h3>
            <p className="text-xs text-muted-foreground">يومي • شهري • سنوي</p>
          </div>
          <span className="tag font-mono-data">REVENUE_BREAKDOWN</span>
        </div>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={revenueBreakdown}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="period" tick={X_TICK} reversed />
            <YAxis tick={Y_TICK} orientation="right" />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => formatIQD(v)} />
            <Bar dataKey="amount" fill="hsl(var(--primary))" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
