import { AppLayout } from "@/components/layout";
import { motion } from "framer-motion";

export default function Privacy() {
  return (
    <AppLayout>
      <div className="container max-w-3xl mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="text-4xl font-bold tracking-tight text-black mb-3">プライバシーポリシー</h1>
          <p className="text-sm text-black/40 mb-12">最終更新日：2024年1月1日</p>

          <div className="space-y-10 text-sm text-black/70 leading-relaxed">
            <section>
              <h2 className="text-base font-semibold text-black mb-4">1. 個人情報の収集</h2>
              <p>SIN JAPAN LLC（以下「当社」）は、本サービスの提供にあたり、以下の個人情報を収集することがあります。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>氏名・メールアドレスなどの登録情報</li>
                <li>サービス利用履歴・生成コンテンツ</li>
                <li>IPアドレス・ブラウザ情報などのアクセス情報</li>
                <li>お支払い情報（クレジットカード情報は決済代行会社が管理します）</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">2. 個人情報の利用目的</h2>
              <p>収集した個人情報は、以下の目的のために利用します。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>本サービスの提供・運営</li>
                <li>ユーザーからのお問い合わせへの対応</li>
                <li>利用規約に違反したユーザーへの対応</li>
                <li>本サービスの改善・新機能の開発</li>
                <li>メンテナンス・重要なお知らせの送信</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">3. 個人情報の第三者提供</h2>
              <p>当社は、次の場合を除いて、あらかじめユーザーの同意を得ることなく、第三者に個人情報を提供することはありません。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>法令に基づく場合</li>
                <li>人の生命・身体・財産の保護のために必要がある場合</li>
                <li>公衆衛生の向上または児童の健全な育成の推進のために必要がある場合</li>
                <li>国の機関もしくは地方公共団体またはその委託を受けた者が法令の定める事務を遂行することに対して協力する必要がある場合</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">4. Cookieの使用</h2>
              <p>本サービスでは、ユーザー体験の向上およびサービス改善のためにCookieを使用しています。ブラウザの設定によりCookieを無効にすることができますが、一部のサービス機能が利用できなくなる場合があります。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">5. 個人情報の安全管理</h2>
              <p>当社は、収集した個人情報の漏洩・滅失・毀損の防止その他の個人情報の安全管理のために必要かつ適切な措置を講じます。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">6. 個人情報の開示・訂正・削除</h2>
              <p>ユーザーは、当社の保有する自己の個人情報の開示・訂正・削除を請求することができます。ご希望の場合は、下記お問い合わせ先までご連絡ください。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">7. プライバシーポリシーの変更</h2>
              <p>当社は、必要に応じて本ポリシーの内容を変更することがあります。変更後のポリシーは本ページに掲載した時点から効力を生じるものとします。</p>
            </section>

            <section className="border-t border-black/8 pt-8">
              <h2 className="text-base font-semibold text-black mb-4">8. お問い合わせ</h2>
              <p>個人情報の取り扱いに関するお問い合わせは、下記までご連絡ください。</p>
              <div className="mt-3 text-xs text-black/40 space-y-1">
                <p>SIN JAPAN LLC</p>
                <p>〒243-0303 神奈川県愛甲郡愛川町中津7287</p>
                <p>TEL：046-212-2325</p>
                <p>Mail：<a href="mailto:info@sinjapan.jp" className="hover:underline">info@sinjapan.jp</a></p>
              </div>
            </section>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
}
