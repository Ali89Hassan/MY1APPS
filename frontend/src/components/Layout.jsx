import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Users,
  Zap,
  FileText,
  Wallet,
  HandCoins,
  Wrench,
  Fuel,
  MessageSquareWarning,
  Bot,
  BarChart3,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Activity,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useState, useEffect } from "react";

const NAV = [
  { to: "/dashboard", label: "الرئيسية", icon: LayoutDashboard, id: "dashboard" },
  { to: "/subscribers", label: "المشتركين", icon: Users, id: "subscribers" },
  { to: "/generators", label: "المولدات", icon: Zap, id: "generators" },
  { to: "/invoices", label: "الفواتير", icon: FileText, id: "invoices" },
  { to: "/payments", label: "المدفوعات", icon: Wallet, id: "payments" },
  { to: "/collection", label: "الجباية", icon: HandCoins, id: "collection" },
  { to: "/maintenance", label: "الصيانة", icon: Wrench, id: "maintenance" },
  { to: "/fuel", label: "الوقود", icon: Fuel, id: "fuel" },
  { to: "/complaints", label: "الشكاوى", icon: MessageSquareWarning, id: "complaints" },
  { to: "/reports", label: "التقارير", icon: BarChart3, id: "reports" },
  { to: "/ai", label: "المساعد الذكي", icon: Bot, id: "ai" },
];

export default function Layout() {
  const { user, logout, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login");
    }
  }, [user, loading, navigate]);

  useEffect(() => { setOpen(false); }, [location.pathname, setOpen]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">جاري التحميل…</div>
      </div>
    );
  }
  if (!user) return null;

  const initials = (user.name || "م").trim().split(" ").slice(0, 2).map((s) => s[0]).join("");

  return (
    <div className="min-h-screen flex bg-background" data-testid="app-layout">
      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 right-0 z-40
          w-72 bg-card border-s border-border flex flex-col
          transform transition-transform duration-200
          ${open ? "translate-x-0" : "translate-x-full lg:translate-x-0"}
        `}
        data-testid="sidebar"
      >
        <div className="p-6 border-b border-border flex items-center gap-3">
          <div className="w-10 h-10 bg-primary grid place-items-center">
            <Zap className="h-6 w-6 text-white" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-display font-extrabold text-lg leading-tight">منصة المولدات</div>
            <div className="text-xs text-muted-foreground">إدارة موحدة • العراق</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                data-testid={`nav-${item.id}`}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border border-transparent
                  ${isActive
                    ? "bg-foreground text-background border-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"}`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="font-display">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <Activity className="h-3 w-3 text-success" />
            <span>الحالة: تشغيل</span>
            <span className="font-mono-data ms-auto">v1.0</span>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-card border-b border-border flex items-center px-4 lg:px-8 gap-4 sticky top-0 z-30">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden btn-sharp"
            data-testid="mobile-menu-button"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>

          <div className="font-display font-bold text-lg hidden md:block">
            {NAV.find((n) => location.pathname.startsWith(n.to))?.label || "—"}
          </div>

          <div className="ms-auto flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="btn-sharp"
              data-testid="theme-toggle"
              aria-label="تبديل المظهر"
            >
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="btn-sharp gap-2 px-2" data-testid="user-menu">
                  <Avatar className="h-8 w-8 rounded-none">
                    {user.picture && <AvatarImage src={user.picture} alt={user.name} className="rounded-none" />}
                    <AvatarFallback className="rounded-none bg-foreground text-background font-bold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden md:flex flex-col items-start text-start">
                    <span className="text-sm font-medium leading-none">{user.name}</span>
                    <span className="text-xs text-muted-foreground leading-none mt-1">{user.role || "مدير"}</span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="control-sharp w-56">
                <DropdownMenuLabel>
                  <div className="font-medium">{user.name}</div>
                  <div className="text-xs text-muted-foreground">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive" data-testid="logout-menu-item">
                  <LogOut className="h-4 w-4 me-2" />
                  تسجيل الخروج
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>

      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}
