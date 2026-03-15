import { AdminStub } from "./_stub";
import { ImageIcon } from "lucide-react";
export default function AdminImageGen() {
  return <AdminStub title="画像生成" subtitle="管理者向け画像生成ジョブ・モデル設定・使用量管理" icon={<ImageIcon className="w-5 h-5" />} />;
}
