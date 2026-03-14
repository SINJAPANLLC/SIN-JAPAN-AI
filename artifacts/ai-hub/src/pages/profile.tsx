import { useState } from "react";
import { format } from "date-fns";
import { useAuth } from "@/hooks/use-auth";
import { useGetCreditWallet, useGetCurrentSubscription, useUpdateUserProfile } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Zap, Crown, User as UserIcon, Loader2, CreditCard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: wallet } = useGetCreditWallet();
  const { data: sub } = useGetCurrentSubscription();
  const updateProfileMutation = useUpdateUserProfile();

  const [name, setName] = useState(user?.name || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfileMutation.mutateAsync({
        data: { name, avatarUrl: avatarUrl || null }
      });
      toast({ title: "Profile updated" });
    } catch (err) {
      toast({ title: "Failed to update profile", variant: "destructive" });
    }
  };

  if (!user) return null;

  return (
    <AppLayout>
      <div className="container mx-auto px-4 md:px-6 py-10 max-w-5xl">
        <h1 className="text-3xl font-display font-bold mb-8">Your Account</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Main Info */}
          <div className="md:col-span-2 space-y-8">
            <Card className="bg-card/50 border-white/10 shadow-lg">
              <CardHeader>
                <CardTitle>Profile Details</CardTitle>
                <CardDescription>Manage your personal information</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdate} className="space-y-6">
                  <div className="flex items-center gap-6">
                    <Avatar className="w-20 h-20 border-2 border-primary/20 shadow-lg">
                      <AvatarImage src={avatarUrl} />
                      <AvatarFallback className="bg-secondary text-2xl">{name.charAt(0) || "U"}</AvatarFallback>
                    </Avatar>
                    <div className="space-y-1.5 flex-1">
                      <Label>Avatar URL (Optional)</Label>
                      <Input 
                        value={avatarUrl} 
                        onChange={e => setAvatarUrl(e.target.value)} 
                        placeholder="https://..."
                        className="bg-background border-white/10"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Full Name</Label>
                      <Input 
                        value={name} 
                        onChange={e => setName(e.target.value)} 
                        required
                        className="bg-background border-white/10"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email Address</Label>
                      <Input 
                        value={user.email} 
                        disabled 
                        className="bg-muted border-transparent text-muted-foreground cursor-not-allowed"
                      />
                    </div>
                  </div>
                  
                  <Button 
                    type="submit" 
                    disabled={updateProfileMutation.isPending || (name === user.name && avatarUrl === (user.avatarUrl || ""))}
                  >
                    {updateProfileMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Save Changes
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="bg-card/50 border-white/10 shadow-lg">
              <CardHeader>
                <CardTitle>Account Security</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Account created on {format(new Date(user.createdAt), 'MMMM d, yyyy')}. 
                  Role: <Badge variant="outline" className="uppercase ml-1">{user.role}</Badge>
                </p>
                <Button variant="outline" className="border-white/10 bg-background hover:bg-secondary">
                  Change Password
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar Info (Wallet & Sub) */}
          <div className="space-y-6">
            
            {/* Wallet Card */}
            <Card className="bg-gradient-to-br from-primary/20 via-card to-card border-primary/20 shadow-xl overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Zap className="w-24 h-24 text-primary" />
              </div>
              <CardHeader className="relative z-10 pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="w-5 h-5 text-primary" />
                  Credit Wallet
                </CardTitle>
              </CardHeader>
              <CardContent className="relative z-10">
                <div className="text-4xl font-display font-bold text-foreground mb-1">
                  {wallet?.balance.toLocaleString() || "0"}
                </div>
                <p className="text-sm text-primary/80 mb-6 font-medium">Available Credits</p>
                
                <div className="space-y-2 text-xs text-muted-foreground mb-6">
                  <div className="flex justify-between">
                    <span>Lifetime Purchased:</span>
                    <span className="font-mono text-foreground">{wallet?.lifetimePurchased.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Lifetime Used:</span>
                    <span className="font-mono text-foreground">{wallet?.lifetimeUsed.toLocaleString()}</span>
                  </div>
                </div>

                <Button className="w-full bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
                  Buy Credits
                </Button>
              </CardContent>
            </Card>

            {/* Sub Card */}
            <Card className="bg-card/80 border-white/10 shadow-lg">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Crown className="w-5 h-5 text-amber-500" />
                  Subscription
                </CardTitle>
              </CardHeader>
              <CardContent>
                {sub ? (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-semibold text-lg">{sub.plan.name}</span>
                      <Badge className={sub.status === 'active' ? 'bg-green-500/20 text-green-400 border-0' : ''}>
                        {sub.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      Renews on {format(new Date(sub.startedAt), 'MMM d, yyyy')}
                    </p>
                    <Button variant="outline" className="w-full border-white/10">Manage Plan</Button>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted-foreground mb-4">You are currently on the free tier.</p>
                    <Button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 shadow-lg shadow-amber-500/20">
                      Upgrade Plan
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </AppLayout>
  );
}
