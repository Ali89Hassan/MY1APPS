import { Zap, Activity, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/context/ThemeContext";
import { Sun, Moon } from "lucide-react";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
export default function Login() {
  const { theme, toggleTheme } = useTheme();

  const handleGoogleLogin = () => {
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background" data-testid="login-page">
      {/* Right side (visual) */}
      <div className="hidden lg:flex flex-col justify-between p-12 login-mesh text-white relative overflow-hidden order-2 lg:order-1">
        <div className="absolute inset-0 grid-bg opacity-20" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary grid place-items-center" data-testid="brand-mark">
              <Zap className="h-6 w-6 text-white" strokeWidth={2.5} />
            </div>
            <div className="font-display font-extrabold text-xl tracking-normal">
              منصة المولدات
            </div>
          </div>
        </div>
        <div className="relative z-10 fade-up">
          <h1 className="font-display text-5xl xl:text-6xl font-extrabold leading-tight">
            إدارة المولدات الأهلية
            <br />
            <span className="text-primary">بدقة صناعية.</span>
          </h1>
          <p className="mt-6 text-white/70 text-lg max-w-xl">
            منصة متكاملة لتتبع المشتركين، إصدار الفواتير، إدارة الجباية والوقود والصيانة —
            مدعومة بالذكاء الاصطناعي. مصممة خصيصاً للسوق العراقي.
          </p>
          <div className="grid grid-cols-3 gap-4 mt-10 pt-8 border-t border-white/10">
            {[
              { v: "12+", l: "وحدة إدارية" },
              { v: "RTL", l: "دعم عربي كامل" },
              { v: "AI", l: "مساعد ذكي" },
            ].map((s) => (
              <div key={s.l}>
                <div className="font-mono-data text-3xl font-bold text-primary">{s.v}</div>
                <div className="text-xs text-white/60 mt-1">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-6 text-xs text-white/50">
          <span className="flex items-center gap-2"><Activity className="h-3 w-3 text-primary" /> مراقبة لحظية</span>
          <span className="flex items-center gap-2"><ShieldCheck className="h-3 w-3 text-primary" /> أمان متقدم</span>
        </div>
      </div>

      {/* Login form */}
      <div className="flex items-center justify-center p-8 lg:p-12 order-1 lg:order-2">
        <div className="w-full max-w-md fade-up">
          <div className="flex items-center justify-between mb-12 lg:mb-16">
            <div className="flex items-center gap-3 lg:hidden">
              <div className="w-10 h-10 bg-primary grid place-items-center">
                <Zap className="h-6 w-6 text-white" strokeWidth={2.5} />
              </div>
              <div className="font-display font-extrabold">منصة المولدات</div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="btn-sharp ms-auto"
              data-testid="login-theme-toggle"
              aria-label="تبديل المظهر"
            >
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </div>

          <div className="space-y-2 mb-10">
            <div className="text-xs font-mono-data text-primary tracking-normal">
              [ ACCESS_REQUIRED ]
            </div>
            <h2 className="font-display text-4xl font-extrabold leading-tight">
              تسجيل الدخول
            </h2>
            <p className="text-muted-foreground text-base">
              ادخل إلى لوحة تحكم إدارة المولدات بحسابك في Google.
            </p>
          </div>

          <Button
            onClick={handleGoogleLogin}
            className="w-full h-14 btn-sharp bg-foreground hover:bg-foreground/90 text-background font-display font-bold text-base"
            data-testid="google-login-button"
          >
            <svg className="h-5 w-5 me-3" viewBox="0 0 24 24">
              <path fill="#FFC400" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#00C853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FF5E00" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#FF1744" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            تسجيل الدخول بحساب Google
          </Button>

          <div className="mt-10 pt-8 border-t border-border space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-3">
              <div className="dot dot-running" />
              <span>الخوادم متصلة • النظام جاهز</span>
            </div>
            <p className="text-xs">
              بتسجيل الدخول، أنت توافق على شروط الاستخدام وسياسة الخصوصية لمنصة إدارة المولدات الأهلية.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
