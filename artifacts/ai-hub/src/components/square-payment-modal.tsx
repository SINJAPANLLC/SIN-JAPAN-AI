import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { CreditCard, Lock, Loader2, CheckCircle } from "lucide-react";

interface PaymentConfig {
  applicationId: string;
  locationId: string;
  squareJsUrl: string;
  isConfigured: boolean;
}

interface SquarePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (result: { paymentId: string; creditsAdded: number; newBalance: number }) => void;
  config: PaymentConfig;
  paymentType: "subscription" | "credit_purchase";
  planId?: number;
  packageId?: string;
  amountYen: number;
  credits: number;
  label: string;
}

declare global {
  interface Window {
    Square?: any;
  }
}

export function SquarePaymentModal({
  isOpen,
  onClose,
  onSuccess,
  config,
  paymentType,
  planId,
  packageId,
  amountYen,
  credits,
  label,
}: SquarePaymentModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const cardInstanceRef = useRef<any>(null);
  const paymentsRef = useRef<any>(null);
  const [sdkLoaded, setSdkLoaded] = useState(false);
  const [cardReady, setCardReady] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const { toast } = useToast();

  // Load Square.js SDK
  useEffect(() => {
    if (!isOpen || !config.isConfigured) return;
    if (window.Square) { setSdkLoaded(true); return; }

    const script = document.createElement("script");
    script.src = config.squareJsUrl;
    script.async = true;
    script.onload = () => setSdkLoaded(true);
    script.onerror = () => toast({ title: "Square SDK の読み込みに失敗しました", variant: "destructive" });
    document.head.appendChild(script);
  }, [isOpen, config]);

  // Initialize card form once SDK is loaded
  useEffect(() => {
    if (!sdkLoaded || !isOpen || !cardRef.current || cardInstanceRef.current) return;

    const initCard = async () => {
      try {
        const payments = window.Square.payments(config.applicationId, config.locationId);
        paymentsRef.current = payments;

        const card = await payments.card({
          style: {
            ".input-container": { borderRadius: "12px", borderColor: "#e5e7eb" },
            ".input-container.is-focus": { borderColor: "#000" },
            ".message-text": { color: "#ef4444" },
          },
        });
        await card.attach(cardRef.current!);
        cardInstanceRef.current = card;
        setCardReady(true);
      } catch (err: any) {
        console.error("Card init error:", err);
        toast({ title: "カードフォームの初期化に失敗しました", description: err.message, variant: "destructive" });
      }
    };

    initCard();

    return () => {
      if (cardInstanceRef.current) {
        cardInstanceRef.current.destroy().catch(() => {});
        cardInstanceRef.current = null;
        setCardReady(false);
      }
    };
  }, [sdkLoaded, isOpen]);

  const handlePay = useCallback(async () => {
    if (!cardInstanceRef.current || processing) return;
    setProcessing(true);
    try {
      const result = await cardInstanceRef.current.tokenize();
      if (result.status !== "OK") {
        const msg = result.errors?.[0]?.message ?? "カード情報を確認してください";
        toast({ title: "カードエラー", description: msg, variant: "destructive" });
        return;
      }

      const res = await fetch("/api/payments/process", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          sourceId: result.token,
          type: paymentType,
          ...(planId ? { planId } : {}),
          ...(packageId ? { packageId } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "お支払いに失敗しました");
      }

      setSucceeded(true);
      setTimeout(() => {
        onSuccess(data);
        setSucceeded(false);
        onClose();
      }, 1500);
    } catch (err: any) {
      toast({ title: "お支払い失敗", description: err.message, variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  }, [processing, paymentType, planId, packageId, onSuccess, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative">
        {/* Header */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-black/30 hover:text-black text-xl font-light"
        >
          ✕
        </button>

        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <CreditCard className="w-5 h-5 text-black/60" />
            <h2 className="text-lg font-bold text-black">お支払い</h2>
          </div>
          <p className="text-sm text-black/40">{label}</p>
        </div>

        {/* Amount summary */}
        <div className="bg-black/3 rounded-xl p-4 mb-6 flex items-center justify-between">
          <div>
            <div className="text-xs text-black/40 mb-0.5">クレジット付与</div>
            <div className="text-2xl font-bold text-black">{credits.toLocaleString()} CR</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-black/40 mb-0.5">お支払い金額</div>
            <div className="text-2xl font-bold text-black">¥{amountYen.toLocaleString()}</div>
          </div>
        </div>

        {!config.isConfigured ? (
          <div className="text-center py-6 text-black/40 text-sm">
            Square のAPI設定が完了していません。<br />管理者にお問い合わせください。
          </div>
        ) : succeeded ? (
          <div className="text-center py-8">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
            <p className="font-semibold text-black">お支払いが完了しました！</p>
            <p className="text-sm text-black/40 mt-1">{credits.toLocaleString()} クレジットを付与しました</p>
          </div>
        ) : (
          <>
            {/* Square Card Form */}
            <div className="mb-4">
              <label className="block text-xs font-medium text-black/50 mb-2 uppercase tracking-wider">
                カード情報
              </label>
              {!sdkLoaded && (
                <div className="flex items-center justify-center h-14 border border-black/10 rounded-xl">
                  <Loader2 className="w-4 h-4 animate-spin text-black/30" />
                </div>
              )}
              <div ref={cardRef} className={sdkLoaded ? "block" : "hidden"} />
            </div>

            <Button
              onClick={handlePay}
              disabled={!cardReady || processing}
              className="w-full bg-black text-white hover:bg-black/85 h-12 text-sm font-semibold rounded-xl"
            >
              {processing ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />処理中...</>
              ) : (
                <>¥{amountYen.toLocaleString()} を支払う</>
              )}
            </Button>

            <div className="flex items-center justify-center gap-1 mt-3 text-xs text-black/30">
              <Lock className="w-3 h-3" />
              <span>Square で安全に処理されます。カード情報はサーバーに送信されません。</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
