import { AdminStub } from "./_stub";
import { Mail } from "lucide-react";
export default function AdminEmailGen() {
  return <AdminStub title="メール生成・営業" subtitle="営業メール・ステップメール・HTMLメールのAI生成・配信" icon={<Mail className="w-5 h-5" />} />;
}
