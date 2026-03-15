import { useState } from "react";
import { useAdminListUsers, useAdminUpdateUser } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Input } from "@/components/ui/input";
import { Users, Search, Shield, User, ChevronRight, ShieldCheck, ShieldOff, UserCheck, UserX, X, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout";

export default function AdminUsers() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [confirmAction, setConfirmAction] = useState<null | "role" | "active">(null);

  if (user?.role !== "admin") { navigate("/"); return null; }

  const { data } = useAdminListUsers();
  const updateUser = useAdminUpdateUser();

  const filtered = (data?.users ?? []).filter((u: any) =>
    !search || u.name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const handleUpdate = async (targetUser: any, changes: Record<string, any>, label: string) => {
    try {
      await updateUser.mutateAsync({ id: targetUser.id, data: changes });
      queryClient.invalidateQueries();
      toast({ title: label });
      // Update selected user locally for immediate UI feedback
      setSelected((prev: any) => prev ? { ...prev, ...changes } : prev);
      setConfirmAction(null);
    } catch (e: any) {
      toast({ title: "更新に失敗しました", description: e.message, variant: "destructive" });
    }
  };

  const isCurrentUser = selected?.id === user?.id;

  return (
    <AdminLayout>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2">
          <Users className="w-5 h-5 text-black/40" /> ユーザー管理
        </h1>
        <p className="text-black/35 mt-1 text-sm">合計 {data?.total ?? 0} 名</p>
      </div>

      {/* Search */}
      <div className="mb-4 relative">
        <Search className="absolute left-3 top-3 w-4 h-4 text-black/25" />
        <Input
          placeholder="名前・メールアドレスで検索..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9 bg-black/5 border-black/10 text-black placeholder:text-black/20 text-sm"
        />
      </div>

      {/* Users Table */}
      <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-black/8 bg-black/2">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-semibold text-black/30">ユーザー</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-black/30">ロール</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-black/30">状態</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-black/30">登録日</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-black/30"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-12 text-center text-sm text-black/25">ユーザーが見つかりません</td></tr>
            ) : filtered.map((u: any) => (
              <tr
                key={u.id}
                onClick={() => { setSelected(u); setConfirmAction(null); }}
                className="border-b border-black/5 last:border-0 hover:bg-black/2 cursor-pointer transition-colors"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${u.isActive ? "bg-black text-white" : "bg-black/10 text-black/30"}`}>
                      {(u.name ?? u.email ?? "?").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium text-sm text-black">{u.name ?? "（名前なし）"}</div>
                      <div className="text-xs text-black/35">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${u.role === "admin" ? "bg-black text-white" : "bg-black/8 text-black/50"}`}>
                    {u.role === "admin" ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />}
                    {u.role === "admin" ? "管理者" : "一般ユーザー"}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${u.isActive ? "bg-black/6 text-black/60" : "bg-red-50 text-red-500"}`}>
                    {u.isActive ? "有効" : "停止中"}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-xs text-black/30">
                  {u.createdAt ? formatDistanceToNow(new Date(u.createdAt), { addSuffix: true, locale: ja }) : "—"}
                </td>
                <td className="px-5 py-3.5">
                  <ChevronRight className="w-4 h-4 text-black/20" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Detail Side Panel */}
      {selected && (
        <div className="fixed inset-0 z-50 flex">
          {/* Overlay */}
          <div className="flex-1 bg-black/20" onClick={() => { setSelected(null); setConfirmAction(null); }} />

          {/* Panel */}
          <div className="w-full max-w-sm bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
            {/* Panel Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-black/6">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${selected.isActive ? "bg-black text-white" : "bg-black/10 text-black/30"}`}>
                  {(selected.name ?? selected.email ?? "?").charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-sm text-black">{selected.name ?? "（名前なし）"}</p>
                  <p className="text-xs text-black/40">{selected.email}</p>
                </div>
              </div>
              <button onClick={() => { setSelected(null); setConfirmAction(null); }} className="p-1.5 rounded-lg hover:bg-black/5 text-black/30 hover:text-black transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Status */}
            <div className="px-6 py-4 border-b border-black/6 space-y-2">
              <p className="text-xs font-semibold text-black/30 mb-3">現在の状態</p>
              <div className="flex items-center justify-between">
                <span className="text-sm text-black/60">ロール</span>
                <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${selected.role === "admin" ? "bg-black text-white" : "bg-black/8 text-black/50"}`}>
                  {selected.role === "admin" ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />}
                  {selected.role === "admin" ? "管理者" : "一般ユーザー"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-black/60">アカウント状態</span>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${selected.isActive ? "bg-black/6 text-black/60" : "bg-red-50 text-red-500"}`}>
                  {selected.isActive ? "有効" : "停止中"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-black/60">登録日</span>
                <span className="text-xs text-black/40">{selected.createdAt ? new Date(selected.createdAt).toLocaleDateString("ja-JP") : "—"}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="px-6 py-5 space-y-3 flex-1">
              <p className="text-xs font-semibold text-black/30 mb-4">アカウント操作</p>

              {isCurrentUser && (
                <div className="flex items-start gap-2 p-3 bg-black/4 rounded-xl text-xs text-black/50">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  自分自身のアカウントは変更できません
                </div>
              )}

              {/* Role Action */}
              {!isCurrentUser && (
                <div className="border border-black/8 rounded-xl overflow-hidden">
                  <div className="p-4">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-black/5 flex items-center justify-center shrink-0">
                        {selected.role === "admin" ? <ShieldOff className="w-4 h-4 text-black/50" /> : <ShieldCheck className="w-4 h-4 text-black/50" />}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-black">
                          {selected.role === "admin" ? "一般ユーザーに変更" : "管理者に変更"}
                        </p>
                        <p className="text-xs text-black/45 mt-0.5 leading-relaxed">
                          {selected.role === "admin"
                            ? "管理者権限を取り消します。このユーザーは管理ページにアクセスできなくなります。"
                            : "管理者権限を付与します。管理ページへのアクセスやユーザー管理が可能になります。"}
                        </p>
                      </div>
                    </div>
                    {confirmAction === "role" ? (
                      <div className="space-y-2">
                        <p className="text-xs text-black/50 bg-black/4 rounded-lg p-2.5">
                          本当に{selected.role === "admin" ? "一般ユーザーに変更" : "管理者に変更"}しますか？
                        </p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleUpdate(selected, { role: selected.role === "admin" ? "user" : "admin" }, selected.role === "admin" ? "一般ユーザーに変更しました" : "管理者に変更しました")}
                            disabled={updateUser.isPending}
                            className="flex-1 text-xs bg-black text-white py-2 rounded-lg hover:bg-black/80 disabled:opacity-50 transition-colors font-medium"
                          >
                            {updateUser.isPending ? "処理中..." : "はい、変更する"}
                          </button>
                          <button onClick={() => setConfirmAction(null)} className="flex-1 text-xs border border-black/10 py-2 rounded-lg hover:bg-black/5 transition-colors text-black/50">
                            キャンセル
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmAction("role")}
                        className="w-full text-xs py-2 rounded-lg border border-black/10 text-black/60 hover:border-black/30 hover:text-black transition-colors font-medium"
                      >
                        {selected.role === "admin" ? "一般ユーザーに変更する" : "管理者に変更する"}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Account Active Action */}
              {!isCurrentUser && (
                <div className="border border-black/8 rounded-xl overflow-hidden">
                  <div className="p-4">
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${selected.isActive ? "bg-red-50" : "bg-black/5"}`}>
                        {selected.isActive ? <UserX className="w-4 h-4 text-red-400" /> : <UserCheck className="w-4 h-4 text-black/50" />}
                      </div>
                      <div>
                        <p className={`text-sm font-semibold ${selected.isActive ? "text-red-500" : "text-black"}`}>
                          {selected.isActive ? "アカウントを停止する" : "アカウントを再開する"}
                        </p>
                        <p className="text-xs text-black/45 mt-0.5 leading-relaxed">
                          {selected.isActive
                            ? "このユーザーのログインとサービス利用を禁止します。いつでも再開できます。"
                            : "このユーザーのアカウントを復元します。再びログインとサービスを利用できます。"}
                        </p>
                      </div>
                    </div>
                    {confirmAction === "active" ? (
                      <div className="space-y-2">
                        <p className="text-xs text-black/50 bg-black/4 rounded-lg p-2.5">
                          本当に{selected.isActive ? "アカウントを停止" : "アカウントを再開"}しますか？
                        </p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleUpdate(selected, { isActive: !selected.isActive }, selected.isActive ? "アカウントを停止しました" : "アカウントを再開しました")}
                            disabled={updateUser.isPending}
                            className={`flex-1 text-xs py-2 rounded-lg disabled:opacity-50 transition-colors font-medium text-white ${selected.isActive ? "bg-red-500 hover:bg-red-600" : "bg-black hover:bg-black/80"}`}
                          >
                            {updateUser.isPending ? "処理中..." : "はい、実行する"}
                          </button>
                          <button onClick={() => setConfirmAction(null)} className="flex-1 text-xs border border-black/10 py-2 rounded-lg hover:bg-black/5 transition-colors text-black/50">
                            キャンセル
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmAction("active")}
                        className={`w-full text-xs py-2 rounded-lg border transition-colors font-medium ${selected.isActive ? "border-red-200 text-red-500 hover:bg-red-50" : "border-black/10 text-black/60 hover:border-black/30 hover:text-black"}`}
                      >
                        {selected.isActive ? "アカウントを停止する" : "アカウントを再開する"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
