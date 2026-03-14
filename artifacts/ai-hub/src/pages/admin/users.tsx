import { useState } from "react";
import { useAdminListUsers, useAdminUpdateUser, useAdminAdjustCredits } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Users, Search, Shield, User, Coins } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout";

const roleLabel: Record<string, string> = { admin: "管理者", user: "一般" };

export default function AdminUsers() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [creditAmount, setCreditAmount] = useState("100");
  const [creditNote, setCreditNote] = useState("");
  const [showCreditModal, setShowCreditModal] = useState(false);

  if (user?.role !== "admin") { navigate("/"); return null; }

  const { data } = useAdminListUsers();
  const updateUser = useAdminUpdateUser();
  const adjustCredits = useAdminAdjustCredits();

  const filtered = data?.users?.filter(u =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleToggleRole = async (u: any) => {
    try {
      await updateUser.mutateAsync({ id: u.id, data: { role: u.role === "admin" ? "user" : "admin" } });
      queryClient.invalidateQueries();
      toast({ title: "ロールを更新しました" });
    } catch (e: any) {
      toast({ title: "失敗しました", description: e.message, variant: "destructive" });
    }
  };

  const handleToggleActive = async (u: any) => {
    try {
      await updateUser.mutateAsync({ id: u.id, data: { isActive: !u.isActive } });
      queryClient.invalidateQueries();
      toast({ title: `ユーザーを${u.isActive ? "無効化" : "有効化"}しました` });
    } catch (e: any) {
      toast({ title: "失敗しました", description: e.message, variant: "destructive" });
    }
  };

  const handleAdjustCredits = async () => {
    if (!selectedUser) return;
    try {
      await adjustCredits.mutateAsync({ data: { userId: selectedUser.id, amount: parseInt(creditAmount), note: creditNote || undefined } });
      queryClient.invalidateQueries();
      toast({ title: "クレジットを調整しました" });
      setShowCreditModal(false);
      setCreditAmount("100");
      setCreditNote("");
    } catch (e: any) {
      toast({ title: "失敗しました", description: e.message, variant: "destructive" });
    }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2"><Users className="w-5 h-5 text-black/40" /> ユーザー管理</h1>
          <p className="text-black/35 mt-1 text-sm">合計 {data?.total ?? 0} 名</p>
        </div>
      </div>

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-3 w-4 h-4 text-black/25" />
        <Input
          placeholder="ユーザーを検索..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9 bg-black/5 border-black/10 text-foreground placeholder:text-black/20 text-sm"
        />
      </div>

      <div className="bg-card border border-black/8 rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-black/8">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">ユーザー</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">ロール</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">状態</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">登録日</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered?.map(u => (
              <tr key={u.id} className="border-b border-black/5 last:border-0 hover:bg-black/2">
                <td className="px-4 py-3">
                  <div className="font-medium text-sm text-black">{u.name}</div>
                  <div className="text-xs text-black/30">{u.email}</div>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={u.role === "admin" ? "default" : "secondary"} className={`text-xs ${u.role === "admin" ? "bg-black text-black" : "bg-black/8 text-black/50 border-0"}`}>
                    {u.role === "admin" ? <Shield className="w-3 h-3 mr-1" /> : <User className="w-3 h-3 mr-1" />}
                    {roleLabel[u.role] ?? u.role}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${u.isActive ? "bg-black/8 text-black/60" : "bg-red-500/10 text-red-400"}`}>
                    {u.isActive ? "有効" : "無効"}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-black/25">
                  {formatDistanceToNow(new Date(u.createdAt), { addSuffix: true, locale: ja })}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" className="h-7 text-xs text-black/40 hover:text-black hover:bg-black/5" onClick={() => handleToggleRole(u)}>
                      {u.role === "admin" ? "降格" : "昇格"}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 text-xs text-black/40 hover:text-black hover:bg-black/5" onClick={() => handleToggleActive(u)}>
                      {u.isActive ? "無効化" : "有効化"}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 text-xs text-black/40 hover:text-black hover:bg-black/5" onClick={() => { setSelectedUser(u); setShowCreditModal(true); }}>
                      <Coins className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={showCreditModal} onOpenChange={setShowCreditModal}>
        <DialogContent className="bg-card border-black/10">
          <DialogHeader><DialogTitle className="text-foreground">クレジット調整 — {selectedUser?.name}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-black/50 text-xs">金額（マイナスで減算）</Label>
              <Input type="number" value={creditAmount} onChange={e => setCreditAmount(e.target.value)} className="mt-1 bg-black/5 border-black/10 text-foreground text-sm" />
            </div>
            <div>
              <Label className="text-black/50 text-xs">メモ（任意）</Label>
              <Input value={creditNote} onChange={e => setCreditNote(e.target.value)} placeholder="調整理由" className="mt-1 bg-black/5 border-black/10 text-foreground placeholder:text-black/20 text-sm" />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" className="border-black/15 text-black/50 hover:text-black text-sm" onClick={() => setShowCreditModal(false)}>キャンセル</Button>
              <Button className="bg-black text-foreground hover:bg-black/90 text-sm" onClick={handleAdjustCredits}>適用</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
