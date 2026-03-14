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
import { useQueryClient } from "@tanstack/react-query";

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
      toast({ title: "User role updated" });
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    }
  };

  const handleToggleActive = async (u: any) => {
    try {
      await updateUser.mutateAsync({ id: u.id, data: { isActive: !u.isActive } });
      queryClient.invalidateQueries();
      toast({ title: `User ${u.isActive ? "disabled" : "enabled"}` });
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    }
  };

  const handleAdjustCredits = async () => {
    if (!selectedUser) return;
    try {
      await adjustCredits.mutateAsync({ data: { userId: selectedUser.id, amount: parseInt(creditAmount), note: creditNote || undefined } });
      queryClient.invalidateQueries();
      toast({ title: "Credits adjusted" });
      setShowCreditModal(false);
      setCreditAmount("100");
      setCreditNote("");
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><Users className="w-6 h-6 text-primary" /> Users</h1>
            <p className="text-muted-foreground mt-1">{data?.total ?? 0} total users</p>
          </div>
          <Button variant="outline" onClick={() => navigate("/admin")}>← Dashboard</Button>
        </div>

        <div className="mb-4 relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>

        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">User</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Role</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Joined</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered?.map(u => (
                <tr key={u.id} className="border-b border-border last:border-0 hover:bg-muted/10">
                  <td className="px-4 py-3">
                    <div>
                      <div className="font-medium text-sm">{u.name}</div>
                      <div className="text-xs text-muted-foreground">{u.email}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={u.role === "admin" ? "default" : "secondary"}>
                      {u.role === "admin" ? <Shield className="w-3 h-3 mr-1" /> : <User className="w-3 h-3 mr-1" />}
                      {u.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${u.isActive ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                      {u.isActive ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(u.createdAt), { addSuffix: true })}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleToggleRole(u)}>
                        {u.role === "admin" ? "Demote" : "Make Admin"}
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleToggleActive(u)}>
                        {u.isActive ? "Disable" : "Enable"}
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setSelectedUser(u); setShowCreditModal(true); }}>
                        <Coins className="w-3 h-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Dialog open={showCreditModal} onOpenChange={setShowCreditModal}>
          <DialogContent>
            <DialogHeader><DialogTitle>Adjust Credits — {selectedUser?.name}</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label>Amount (use negative to deduct)</Label>
                <Input type="number" value={creditAmount} onChange={e => setCreditAmount(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Note (optional)</Label>
                <Input value={creditNote} onChange={e => setCreditNote(e.target.value)} placeholder="Reason for adjustment" className="mt-1" />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowCreditModal(false)}>Cancel</Button>
                <Button onClick={handleAdjustCredits}>Apply</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
