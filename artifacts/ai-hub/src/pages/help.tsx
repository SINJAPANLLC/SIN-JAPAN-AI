import { useState } from "react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { ChevronDown, ChevronRight, Mail, MessageCircle } from "lucide-react";
import { Link } from "wouter";

const FAQS = [
  {
    category: "アカウント",
    items: [
      {
        q: "パスワードを忘れた場合はどうすればいいですか？",
        a: "ログインページの「パスワードを忘れた方」からメールアドレスを入力してください。再設定用のリンクをお送りします。"
      },
      {
        q: "メールアドレスを変更できますか？",
        a: "現在、メールアドレスの変更は設定ページからは行えません。変更をご希望の場合は info@sinjapan.jp までお問い合わせください。"
      },
      {
        q: "アカウントを削除したい場合は？",
        a: "設定ページの「アカウントを削除する」からお手続きいただけます。削除後はすべてのデータが消去され、復元できません。"
      },
    ]
  },
  {
    category: "クレジット・料金",
    items: [
      {
        q: "クレジットとは何ですか？",
        a: "クレジットはAIモデルを利用する際に消費するポイントです。各モデルによって消費量が異なります。クレジット残高はヘッダーまたはクレジットページで確認できます。"
      },
      {
        q: "クレジットはどのように購入できますか？",
        a: "クレジットページまたは料金プランページからご購入いただけます。クレジットカード・各種決済方法に対応しています。"
      },
      {
        q: "購入したクレジットに有効期限はありますか？",
        a: "購入したクレジットに有効期限はありません。ただし、サブスクリプションに付属するクレジットは翌月への繰り越しができない場合があります。"
      },
    ]
  },
  {
    category: "AIモデルの利用",
    items: [
      {
        q: "どのAIモデルが使えますか？",
        a: "GPT-4o・Claude・Gemini・Grokなど50以上のAIモデルが利用可能です。ホームページやチャットページのモデルピッカーから選択できます。"
      },
      {
        q: "生成した画像・動画は保存できますか？",
        a: "生成された画像・動画はダウンロードボタンから保存できます。また、履歴ページから過去の生成結果を確認できます。"
      },
      {
        q: "APIで利用できますか？",
        a: "はい、開発者ページからAPIキーを発行することで、外部アプリケーションからも本サービスのAIモデルを利用できます。"
      },
    ]
  },
  {
    category: "その他",
    items: [
      {
        q: "法人・チームプランはありますか？",
        a: "法人向けのエンタープライズプランをご用意しております。詳細は info@sinjapan.jp までお問い合わせください。"
      },
      {
        q: "領収書・請求書の発行はできますか？",
        a: "クレジットページの「お支払い履歴」から領収書をダウンロードできます。請求書が必要な場合はお問い合わせください。"
      },
    ]
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-black/6 last:border-0">
      <button
        className="w-full flex items-start justify-between gap-4 py-4 text-left"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="text-sm text-black font-medium leading-relaxed">{q}</span>
        <ChevronDown className={`w-4 h-4 text-black/30 flex-shrink-0 mt-0.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <p className="text-sm text-black/50 leading-relaxed pb-4">{a}</p>
      )}
    </div>
  );
}

export default function Help() {
  return (
    <AppSidebarLayout>
      <div className="max-w-xl mx-auto px-4 py-10">
        <div className="mb-10">
          <h1 className="text-2xl font-bold text-black mb-1.5">ヘルプ</h1>
          <p className="text-sm text-black/40">よくある質問とお問い合わせ先</p>
        </div>

        <div className="space-y-8">
          {FAQS.map((section) => (
            <section key={section.category}>
              <p className="text-xs font-semibold text-black/40 uppercase tracking-widest mb-4">{section.category}</p>
              <div className="rounded-2xl border border-black/8 px-6">
                {section.items.map((item) => (
                  <FaqItem key={item.q} q={item.q} a={item.a} />
                ))}
              </div>
            </section>
          ))}

          {/* お問い合わせ */}
          <section>
            <p className="text-xs font-semibold text-black/40 uppercase tracking-widest mb-4">お問い合わせ</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Link href="/contact">
                <div className="rounded-2xl border border-black/8 p-6 hover:bg-black/2 transition-colors flex items-start gap-4 cursor-pointer">
                  <Mail className="w-5 h-5 text-black/40 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-black mb-1">お問い合わせフォーム</p>
                    <p className="text-xs text-black/40">info@sinjapanai.com</p>
                    <p className="text-xs text-black/30 mt-1 flex items-center gap-0.5">フォームで送信 <ChevronRight className="w-3 h-3" /></p>
                  </div>
                </div>
              </Link>
              <Link href="/developer">
                <div className="rounded-2xl border border-black/8 p-6 hover:bg-black/2 transition-colors flex items-start gap-4 cursor-pointer h-full">
                  <MessageCircle className="w-5 h-5 text-black/40 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-black mb-1">開発者向けサポート</p>
                    <p className="text-xs text-black/40">APIの利用・モデル申請</p>
                    <p className="text-xs text-black/30 mt-1 flex items-center gap-0.5">
                      開発者ページへ <ChevronRight className="w-3 h-3" />
                    </p>
                  </div>
                </div>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
