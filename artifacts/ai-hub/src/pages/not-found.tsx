import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, AlertTriangle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center px-4">
        <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="w-8 h-8 text-white/30" />
        </div>
        <h1 className="text-6xl font-bold text-white mb-3">404</h1>
        <h2 className="text-xl font-semibold text-white/50 mb-3">ページが見つかりません</h2>
        <p className="text-white/25 mb-8 max-w-xs mx-auto text-sm">
          お探しのページは存在しないか、移動した可能性があります。
        </p>
        <Link href="/">
          <Button className="bg-white text-black hover:bg-white/90 gap-2 text-sm">
            <Home className="w-4 h-4" />
            ホームへ戻る
          </Button>
        </Link>
      </div>
    </div>
  );
}
