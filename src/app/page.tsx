"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Key, Database, Zap, Lock, Terminal, Loader2 } from "lucide-react";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [hasKeys, setHasKeys] = useState(false);
  const [isProd, setIsProd] = useState(false);

  useEffect(() => {
    // Check if we are in prod and if keys are missing
    const checkEnv = async () => {
      const res = await fetch("/api/env-check");
      if (res.ok) {
        const data = await res.json();
        setHasKeys(data.hasKeys);
        setIsProd(data.isProd);
      }
      setMounted(true);
    };
    checkEnv();
  }, []);

  if (!mounted) return null;

  if (!hasKeys && isProd) {
    return <ProductionMissingKeys />;
  }

  if (!hasKeys) {
    return <SetupStepper onComplete={() => window.location.reload()} />;
  }

  return <RagChat />;
}

// ----------------------------------------------------------------------
// RAG CHAT INTERFACE
// ----------------------------------------------------------------------
function RagChat() {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<{role: 'user' | 'assistant', content: string}[]>([]);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setMessages(prev => [...prev, { role: 'user', content: query }]);
    setLoading(true);
    setQuery("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.answer || data.error }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: "An error occurred." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20 font-sans p-8 flex flex-col items-center">
      <div className="w-full max-w-3xl flex flex-col h-[90vh]">
        <div className="py-6 border-b border-white/10 mb-6">
          <h1 className="text-2xl font-medium tracking-tight text-white/90">Zero-Cost RAG AI</h1>
          <p className="text-sm text-white/50 mt-1">Free local embeddings + DeepSeek Generation + Upstash Rate Limiting</p>
        </div>

        <div className="flex-1 overflow-y-auto space-y-6 pb-20 no-scrollbar">
          {messages.length === 0 && (
            <div className="h-full flex items-center justify-center text-white/30 text-sm">
              Ask a question about the RDI framework or Zero-Cost RAG...
            </div>
          )}
          {messages.map((m, i) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={i}
              className={cn(
                "p-5 rounded-2xl max-w-[85%] text-[15px] leading-relaxed",
                m.role === 'user' 
                  ? "bg-white/5 border border-white/10 ml-auto rounded-tr-sm" 
                  : "bg-transparent border border-white/5 mr-auto rounded-tl-sm text-white/80"
              )}
            >
              {m.content}
            </motion.div>
          ))}
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center space-x-2 text-white/40 p-4">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Synthesizing...</span>
            </motion.div>
          )}
        </div>

        <form onSubmit={onSubmit} className="relative mt-auto mb-4">
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask the brain..."
            className="w-full bg-white/5 border border-white/10 text-white rounded-full px-6 py-4 outline-none focus:border-white/30 transition-all placeholder:text-white/20 text-sm"
          />
          <button
            type="submit"
            disabled={!query.trim() || loading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-white text-black rounded-full hover:bg-white/90 transition-colors disabled:opacity-50"
          >
            <Zap className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs text-white/30 pb-4">
          Architected by <a href="https://github.com/iban-ai" target="_blank" className="hover:text-white/80 transition-colors">Ibán López</a> • <a href="https://github.com/iban-ai/zero-cost-rag-template" target="_blank" className="hover:text-white/80 transition-colors">GitHub Repository</a>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// SETUP STEPPER (DEV)
// ----------------------------------------------------------------------
function SetupStepper({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    supabaseUrl: "",
    supabaseKey: "",
    deepseekKey: "",
    redisUrl: "",
    redisToken: "",
  });

  const handleSave = async () => {
    setSaving(true);
    await fetch("/api/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    onComplete();
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-xl">
        <div className="mb-12 text-center">
          <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mx-auto mb-6 border border-white/10 shadow-[0_0_30px_rgba(255,255,255,0.05)]">
            <Terminal className="w-6 h-6 text-white/80" />
          </div>
          <h1 className="text-3xl font-medium tracking-tight mb-3">Initialize Brain</h1>
          <p className="text-white/50 text-sm leading-relaxed max-w-md mx-auto">
            Configure your environment variables to spin up the zero-cost RAG architecture locally.
          </p>
        </div>

        <div className="bg-[#0A0A0A] border border-white/10 p-8 rounded-3xl relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          
          <div className="flex space-x-2 mb-8">
            {[1, 2, 3].map((s) => (
              <div key={s} className={cn("h-1 flex-1 rounded-full transition-colors duration-500", step >= s ? "bg-white" : "bg-white/10")} />
            ))}
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="flex items-center space-x-3 mb-6">
                  <Database className="w-5 h-5 text-white/70" />
                  <h2 className="text-lg font-medium">Supabase pgvector</h2>
                </div>
                <div className="space-y-4">
                  <Input label="Project URL" value={form.supabaseUrl} onChange={(v: string) => setForm({ ...form, supabaseUrl: v })} placeholder="https://..." />
                  <Input label="Service Role Key (Bypasses RLS)" value={form.supabaseKey} onChange={(v: string) => setForm({ ...form, supabaseKey: v })} type="password" />
                </div>
                <Button onClick={() => setStep(2)} disabled={!form.supabaseUrl || !form.supabaseKey} className="mt-8 w-full" />
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="flex items-center space-x-3 mb-6">
                  <Key className="w-5 h-5 text-white/70" />
                  <h2 className="text-lg font-medium">DeepSeek Generation</h2>
                </div>
                <div className="space-y-4">
                  <Input label="API Key" value={form.deepseekKey} onChange={(v: string) => setForm({ ...form, deepseekKey: v })} type="password" placeholder="sk-..." />
                  <p className="text-xs text-white/40 mt-2">Used strictly for generation. Embeddings run locally via Transformers.js.</p>
                </div>
                <div className="flex space-x-3 mt-8">
                  <Button onClick={() => setStep(1)} variant="secondary" text="Back" />
                  <Button onClick={() => setStep(3)} disabled={!form.deepseekKey} className="flex-1" />
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="flex items-center space-x-3 mb-6">
                  <Lock className="w-5 h-5 text-white/70" />
                  <h2 className="text-lg font-medium">Upstash Rate Limiter</h2>
                </div>
                <div className="space-y-4">
                  <Input label="Redis REST URL" value={form.redisUrl} onChange={(v: string) => setForm({ ...form, redisUrl: v })} placeholder="https://..." />
                  <Input label="Redis REST Token" value={form.redisToken} onChange={(v: string) => setForm({ ...form, redisToken: v })} type="password" />
                </div>
                <div className="flex space-x-3 mt-8">
                  <Button onClick={() => setStep(2)} variant="secondary" text="Back" />
                  <Button 
                    onClick={handleSave} 
                    disabled={!form.redisUrl || !form.redisToken || saving} 
                    className="flex-1"
                    text={saving ? "Writing .env.local..." : "Initialize Architecture"}
                    icon={saving ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <Check className="w-4 h-4 ml-2" />}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// PROD MISSING KEYS
// ----------------------------------------------------------------------
function ProductionMissingKeys() {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-6 text-center">
      <div className="max-w-md">
        <div className="w-12 h-12 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="text-white text-xl font-medium mb-3">Missing Configuration</h1>
        <p className="text-white/50 text-sm leading-relaxed mb-6">
          Production environment detected, but API keys are missing. Please configure your environment variables in your Vercel or Docker settings.
        </p>
        <div className="bg-white/5 p-4 rounded-xl text-left font-mono text-xs text-white/70 space-y-2 border border-white/5">
          <div>NEXT_PUBLIC_SUPABASE_URL</div>
          <div>SUPABASE_SERVICE_ROLE_KEY</div>
          <div>DEEPSEEK_API_KEY</div>
          <div>UPSTASH_REDIS_REST_URL</div>
          <div>UPSTASH_REDIS_REST_TOKEN</div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// UI HELPERS
// ----------------------------------------------------------------------
function Input({ label, value, onChange, type = "text", placeholder }: any) {
  return (
    <div>
      <label className="block text-xs font-medium text-white/50 mb-2 uppercase tracking-wider">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:bg-white/10 focus:border-white/30 transition-all placeholder:text-white/20"
      />
    </div>
  );
}

function Button({ onClick, disabled, className, text = "Continue", variant = "primary", icon }: any) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "px-6 py-3 rounded-xl text-sm font-medium transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed",
        variant === "primary" ? "bg-white text-black hover:bg-white/90" : "bg-white/5 text-white hover:bg-white/10",
        className
      )}
    >
      {text}
      {icon}
    </button>
  );
}
