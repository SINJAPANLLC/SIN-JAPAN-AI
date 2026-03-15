import { AdminStub } from "./_stub";
import { LineChart } from "lucide-react";
export default function AdminUserAnalytics() {
  return <AdminStub title="ユーザー分析" subtitle="アクティブ率・リテンション・コホート分析" icon={<LineChart className="w-5 h-5" />} />;
}
