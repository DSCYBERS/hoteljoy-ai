import React, { useEffect, useRef, useState } from "react";
import { ShieldCheck, Lock, RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getCloudflareDiagnostic } from "@/lib/cloudflare-diagnostic.functions";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        params: {
          sitekey: string;
          callback: (token: string) => void;
          'error-callback'?: (code: string) => void;
          'expired-callback'?: () => void;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'compact' | 'flexible';
        }
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onError?: (err: string) => void;
  className?: string;
}

export function TurnstileWidget({ onVerify, onError, className = "" }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "verified" | "error">("loading");
  const sitekey = import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITEKEY;

  useEffect(() => {
    if (!sitekey) {
      setStatus("error");
      onError?.("Turnstile is not configured");
      return;
    }
    let isMounted = true;

    function renderWidget() {
      if (!containerRef.current || !window.turnstile) return;

      try {
        if (widgetIdRef.current) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
        }

        const id = window.turnstile.render(containerRef.current, {
          sitekey,
          theme: "auto",
          size: "normal",
          callback: (token: string) => {
            if (!isMounted) return;
            setStatus("verified");
            onVerify(token);
          },
          "error-callback": (err: string) => {
            if (!isMounted) return;
            setStatus("error");
            onError?.(err);
          },
          "expired-callback": () => {
            if (!isMounted) return;
            setStatus("ready");
          },
        });

        widgetIdRef.current = id;
        setStatus("ready");
      } catch (e) {
        console.error("Turnstile render error:", e);
        setStatus("error");
      }
    }

    if (window.turnstile) {
      renderWidget();
    } else {
      // Check if script is already present
      const existingScript = document.getElementById("cf-turnstile-script");
      if (!existingScript) {
        const script = document.createElement("script");
        script.id = "cf-turnstile-script";
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.onload = () => {
          if (isMounted) renderWidget();
        };
        script.onerror = () => {
          if (isMounted) setStatus("error");
        };
        document.head.appendChild(script);
      } else {
        const interval = setInterval(() => {
          if (window.turnstile) {
            clearInterval(interval);
            if (isMounted) renderWidget();
          }
        }, 100);
        return () => clearInterval(interval);
      }
    }

    return () => {
      isMounted = false;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, [sitekey, onVerify, onError]);

  return (
    <div className={`turnstile-container flex flex-col items-center justify-center p-2 rounded-lg border border-border/40 bg-muted/20 ${className}`}>
      <div ref={containerRef} className="min-h-[65px] flex items-center justify-center" />
      <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-muted-foreground select-none">
        <ShieldCheck className="h-3 w-3 text-emerald-500" />
        <span>{status === "verified" ? "Cloudflare Turnstile verified" : status === "error" ? "Turnstile unavailable" : "Cloudflare Turnstile challenge"}</span>
      </div>
    </div>
  );
}

export function EdgeSecurityBadge() {
  const [isOpen, setIsOpen] = useState(false);
  const runDiagnostic = useServerFn(getCloudflareDiagnostic);
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["edge-security-diagnostic"],
    queryFn: () => runDiagnostic(),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const diag = data?.diagnostic;
  const isVerified = Boolean(diag?.cloudflareNameservers && diag?.httpsReachable);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/15 transition-colors"
        title={isVerified ? `Verified live for ${diag?.hostname}` : "Click to inspect live edge diagnostic"}
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className={`relative inline-flex rounded-full h-2 w-2 ${isVerified ? "bg-emerald-500" : isLoading ? "bg-amber-400" : "bg-amber-500"}`}></span>
        </span>
        <ShieldCheck className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">
          {isLoading
            ? "Checking Edge…"
            : isVerified
              ? `Edge Verified · ${diag?.hostname}`
              : diag?.httpsReachable
                ? "HTTPS Active"
                : "Edge Check Needed"}
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 p-4 bg-popover text-popover-foreground border border-border rounded-xl shadow-xl z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/50">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-500" />
              <h4 className="text-xs font-semibold uppercase tracking-wider">Edge Security Posture</h4>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Domain Protection:</span>
              <span className={`font-mono text-[11px] font-medium ${diag?.cloudflareNameservers ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600"}`}>
                {isLoading ? "Checking…" : diag?.cloudflareNameservers ? `Cloudflare DNS (${diag.nameservers.length} NS)` : "Not verified"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">HTTPS Enforcement:</span>
              <span className={`font-medium ${diag?.httpsReachable ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                {isLoading ? "Checking…" : diag?.httpsReachable ? "Active (HTTPS 200)" : "Unreachable"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">HTTP Edge Layer:</span>
              <span className="font-medium text-emerald-600 dark:text-emerald-400">
                {diag?.cloudflareHttpEdge
                  ? `Cloudflare (${diag.rayId || "CF-Ray"})`
                  : diag?.httpsReachable
                    ? "Vercel Edge TLS"
                    : "Unverified"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Turnstile Verification:</span>
              <span className={`font-mono text-[11px] ${data?.turnstileConfigured ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                {data?.turnstileConfigured ? "Siteverify + Widget" : "Not configured"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">D1 Edge Audit Trail:</span>
              <span className={`font-medium ${data?.d1Configured ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                {data?.d1Configured ? "Configured" : "Not configured"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">KV Security Cache:</span>
              <span className={`font-medium ${data?.kvConfigured ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                {data?.kvConfigured ? "Configured" : "Not configured"}
              </span>
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground">
            <span>{diag?.checkedAt ? `Checked ${new Date(diag.checkedAt).toLocaleTimeString()}` : "Live DNS + HTTP evidence"}</span>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1 text-primary hover:underline disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
