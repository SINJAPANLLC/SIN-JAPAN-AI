import { ReactNode } from "react";
import { AdminLayout } from "@/components/layout";

interface AdminStubProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
}

export function AdminStub({ title, subtitle, icon }: AdminStubProps) {
  return (
    <AdminLayout>
      <div className="p-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-2">
          {icon && <span className="text-black/30">{icon}</span>}
          <h1 className="text-xl font-bold text-black">{title}</h1>
        </div>
        {subtitle && <p className="text-sm text-black/40 mb-8">{subtitle}</p>}
        <div className="border-2 border-dashed border-black/8 rounded-2xl p-16 flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-full bg-black/5 flex items-center justify-center mb-1">
            <span className="text-xl">🚧</span>
          </div>
          <p className="text-sm font-semibold text-black/40">このページは準備中です</p>
          <p className="text-xs text-black/25">Coming soon — 近日公開予定</p>
        </div>
      </div>
    </AdminLayout>
  );
}
