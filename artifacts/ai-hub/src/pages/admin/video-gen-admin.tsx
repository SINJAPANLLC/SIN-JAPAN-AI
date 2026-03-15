import { AdminStub } from "./_stub";
import { Video } from "lucide-react";
export default function AdminVideoGen() {
  return <AdminStub title="動画生成" subtitle="管理者向け動画生成ジョブ・モデル設定・レンダリングキュー" icon={<Video className="w-5 h-5" />} />;
}
