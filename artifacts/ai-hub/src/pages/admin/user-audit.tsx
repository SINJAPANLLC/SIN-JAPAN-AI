import { AdminStub } from "./_stub";
import { UserCheck } from "lucide-react";
export default function AdminUserAudit() {
  return <AdminStub title="ユーザー監査" subtitle="ログイン履歴・不審行動検知・アカウント状態確認" icon={<UserCheck className="w-5 h-5" />} />;
}
