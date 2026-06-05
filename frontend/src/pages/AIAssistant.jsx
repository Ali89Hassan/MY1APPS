import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, User as UserIcon, Sparkles, Fuel, TrendingUp, Wrench } from "lucide-react";
import { API } from "@/lib/api";

const SUGGESTIONS = [
  { icon: Fuel, label: "توقع استهلاك الوقود الشهري", context: "fuel_predict", prompt: "ما هو توقعك لاستهلاك الوقود الشهر القادم بناءً على البيانات الحالية؟" },
  { icon: TrendingUp, label: "تحليل الإيرادات", context: "revenue_analysis", prompt: "حلّل لي الإيرادات والديون وأعطني نصائح لتحسين التحصيل" },
  { icon: Wrench, label: "توقع الأعطال", context: "fault_predict", prompt: "بناءً على ساعات التشغيل والأعطال السابقة، ما هي المولدات الأكثر عُرضة للأعطال؟" },
];

const newMsgId = () => `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    { id: newMsgId(), role: "assistant", content: "هلا والله! أنا المساعد الذكي لمنصة إدارة المولدات. اسألني عن الوقود، الإيرادات، الأعطال، أو أي شيء يخص إدارة مولداتك." },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const listRef = useRef(null);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  const send = useCallback(async (text, contextType = "chat") => {
    if (!text.trim() || sending) return;
    setSending(true);
    setMessages((m) => [
      ...m,
      { id: newMsgId(), role: "user", content: text },
      { id: newMsgId(), role: "assistant", content: "" },
    ]);
    setInput("");

    try {
      const res = await fetch(`${API}/ai/chat`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, session_id: sessionId, context_type: contextType }),
      });
      if (!res.ok || !res.body) throw new Error("stream failed");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n\n");
        buf = lines.pop() || "";
        for (const ln of lines) {
          if (!ln.startsWith("data: ")) continue;
          try {
            const payload = JSON.parse(ln.slice(6));
            if (payload.delta) {
              setMessages((m) => {
                const c = [...m];
                c[c.length - 1] = { ...c[c.length - 1], content: c[c.length - 1].content + payload.delta };
                return c;
              });
            }
            if (payload.session_id) setSessionId(payload.session_id);
            if (payload.error) {
              setMessages((m) => {
                const c = [...m];
                c[c.length - 1] = { ...c[c.length - 1], role: "assistant", content: `خطأ: ${payload.error}` };
                return c;
              });
            }
          } catch (parseErr) {
            console.warn("SSE parse error:", parseErr?.message, ln);
          }
        }
      }
    } catch (err) {
      console.error("AI chat failed:", err);
      setMessages((m) => {
        const c = [...m];
        c[c.length - 1] = { ...c[c.length - 1], role: "assistant", content: "تعذّر الاتصال بالمساعد. حاول مجدداً." };
        return c;
      });
    } finally {
      setSending(false);
    }
  }, [sending, sessionId]);

  return (
    <div className="space-y-4 fade-up" data-testid="ai-page">
      <div>
        <div className="text-xs font-mono-data text-primary">[ AI_ASSISTANT ]</div>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1 flex items-center gap-3">
          المساعد الذكي
          <span className="tag font-mono-data text-primary border-primary/40"><Sparkles className="h-3 w-3" /> Claude Sonnet 4.5</span>
        </h1>
        <p className="text-muted-foreground mt-1">مساعد عربي ذكي للتحليلات والتوقعات الإدارية</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {SUGGESTIONS.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.label}
              onClick={() => send(s.prompt, s.context)}
              disabled={sending}
              className="text-start bg-card border border-border p-4 hover:border-primary transition-colors group disabled:opacity-50"
              data-testid={`ai-suggestion-${s.context}`}
            >
              <Icon className="h-5 w-5 text-primary mb-2" />
              <div className="font-display font-medium text-sm">{s.label}</div>
              <div className="text-xs text-muted-foreground mt-1 group-hover:text-foreground">اضغط للتشغيل ←</div>
            </button>
          );
        })}
      </div>

      <div className="bg-card border border-border flex flex-col h-[60vh]">
        <div ref={listRef} className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((m, i) => (
            <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`} data-testid={`ai-message-${i}`}>
              <div className={`w-9 h-9 grid place-items-center shrink-0 ${m.role === "user" ? "bg-foreground text-background" : "bg-primary text-white"}`}>
                {m.role === "user" ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>
              <div className={`max-w-[80%] px-4 py-3 border ${m.role === "user" ? "bg-secondary border-border" : "bg-background border-border"}`}>
                <div className="text-sm leading-relaxed whitespace-pre-wrap">{m.content || (sending && m.role === "assistant" ? "…" : "")}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-border p-3 flex items-center gap-2">
          <Input
            placeholder="اسأل المساعد بالعربية…"
            className="control-sharp"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            disabled={sending}
            data-testid="ai-input"
          />
          <Button
            className="btn-sharp bg-primary hover:bg-primary/90"
            onClick={() => send(input)}
            disabled={sending || !input.trim()}
            data-testid="ai-send-button"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
