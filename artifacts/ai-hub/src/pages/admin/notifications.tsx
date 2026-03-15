import { AdminStub } from "./_stub";
import { BellRing } from "lucide-react";
export default function AdminNotifications() {
  return <AdminStub title="通知管理" subtitle="プッシュ通知・アプリ内通知・配信ログ管理" icon={<BellRing className="w-5 h-5" />} />;
}
