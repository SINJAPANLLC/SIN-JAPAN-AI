import { AdminStub } from "./_stub";
import { BookOpen } from "lucide-react";
export default function AdminAgentTraining() {
  return <AdminStub title="エージェント学習管理" subtitle="エージェントのプロンプト調整・評価・バージョン管理" icon={<BookOpen className="w-5 h-5" />} />;
}
