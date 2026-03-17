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
          <p className="text-sm text-black/40 mb-12">最終更新日：2025年6月1日</p>

          <div className="space-y-10 text-sm text-black/70 leading-relaxed">

            <section>
              <h2 className="text-base font-semibold text-black mb-4">1. はじめに</h2>
              <p>SIN JAPAN AI LLC（以下「当社」）は、AIプラットフォームサービス「SIN JAPAN AI」（以下「本サービス」）を提供するにあたり、ユーザーの個人情報の保護を最重要事項のひとつとして捉えています。</p>
              <p className="mt-3">本プライバシーポリシー（以下「本ポリシー」）は、当社がどのような個人情報を収集し、どのような目的で利用し、どのように保護するかを説明するものです。本サービスをご利用になる前に、本ポリシーをよくお読みください。本サービスを利用することにより、ユーザーは本ポリシーの内容に同意したものとみなします。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">2. 収集する情報</h2>
              <p>当社は、以下の情報を収集することがあります。</p>

              <h3 className="text-sm font-semibold text-black/70 mt-4 mb-2">2-1. ユーザーから直接提供される情報</h3>
              <ul className="space-y-1 list-disc list-inside text-black/60">
                <li>氏名・表示名</li>
                <li>メールアドレス</li>
                <li>パスワード（ハッシュ化して保存）</li>
                <li>プロフィール画像</li>
                <li>お支払い情報（カード番号は決済代行会社が管理し、当社は保有しません）</li>
                <li>お問い合わせ内容</li>
              </ul>

              <h3 className="text-sm font-semibold text-black/70 mt-4 mb-2">2-2. サービス利用時に自動収集される情報</h3>
              <ul className="space-y-1 list-disc list-inside text-black/60">
                <li>IPアドレス・アクセス元の地域情報</li>
                <li>ブラウザの種類・バージョン・設定言語</li>
                <li>デバイス情報（OS、画面解像度等）</li>
                <li>ログインの日時・回数・使用端末</li>
                <li>本サービス内の操作ログ・閲覧ページ情報</li>
                <li>Cookieおよび類似技術により収集される情報</li>
              </ul>

              <h3 className="text-sm font-semibold text-black/70 mt-4 mb-2">2-3. AI利用に関する情報</h3>
              <ul className="space-y-1 list-disc list-inside text-black/60">
                <li>ユーザーが入力したプロンプト・テキスト</li>
                <li>アップロードしたファイル・画像</li>
                <li>AIが生成したコンテンツ（テキスト・画像・音声・動画）</li>
                <li>利用モデル・利用回数・消費クレジット数</li>
                <li>会話履歴（ユーザーが削除するまで保持）</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">3. 情報の利用目的</h2>
              <p>収集した情報は、以下の目的のために利用します。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>本サービスのアカウント管理・認証</li>
                <li>AIコンテンツ生成サービスの提供</li>
                <li>クレジット残高管理・決済処理</li>
                <li>ユーザーからのお問い合わせ対応・サポート</li>
                <li>本サービスの品質向上・新機能開発・バグ修正</li>
                <li>不正利用・規約違反の検知と対応</li>
                <li>利用規約に基づく措置（アカウント停止等）の実施</li>
                <li>当社サービスに関する重要なお知らせの送信</li>
                <li>統計分析・市場調査（個人を特定しない形式）</li>
                <li>セキュリティインシデントへの対応</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">4. 第三者への情報提供</h2>
              <p>当社は、以下の場合を除き、ユーザーの同意なく個人情報を第三者に提供しません。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>法令に基づく開示請求があった場合</li>
                <li>人の生命・身体・財産の保護のために必要な場合</li>
                <li>国・地方公共団体の法令業務への協力が必要な場合</li>
                <li>合併・事業承継・会社分割等の企業再編に際して事業を承継する者への提供（承継後も本ポリシーに従って管理します）</li>
              </ul>

              <h3 className="text-sm font-semibold text-black/70 mt-4 mb-2">業務委託先への提供</h3>
              <p className="text-black/60">当社は、以下の業務委託先に個人情報を提供する場合があります。これらの業務委託先は当社の指示に従い、提供された情報を適切に管理する義務を負います。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li><strong>OpenRouter</strong>（AI APIルーティング）— テキスト生成プロンプトの中継処理</li>
                <li><strong>Fal.ai</strong>（画像・動画生成AI）— 生成リクエストの処理</li>
                <li><strong>ElevenLabs</strong>（音声合成AI）— 音声生成リクエストの処理</li>
                <li><strong>Neon</strong>（クラウドデータベース）— ユーザーデータの格納</li>
                <li><strong>Square</strong>（決済処理）— 支払い情報の処理</li>
                <li>その他、サービス運営に必要なクラウドインフラプロバイダー</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">5. Cookieおよびトラッキング技術</h2>
              <p>本サービスでは、以下の目的でCookieおよび類似の技術を使用しています。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li><strong>必須Cookie：</strong>ログイン状態の維持、セキュリティ保護</li>
                <li><strong>機能Cookie：</strong>言語設定・UIの表示設定の記憶</li>
                <li><strong>分析Cookie：</strong>サービス改善のためのアクセス解析</li>
              </ul>
              <p className="mt-3">ブラウザの設定によりCookieを無効化することができますが、一部の機能が正常に動作しなくなる場合があります。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">6. データの保持期間</h2>
              <p>当社は、以下の基準に従って個人情報を保持します。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li><strong>アカウント情報：</strong>アカウント削除後30日間（不正利用調査に必要な場合は最大1年間）</li>
                <li><strong>会話履歴：</strong>ユーザーが削除するまで、またはアカウント削除後30日間</li>
                <li><strong>支払い記録：</strong>日本の法令に基づき最大7年間</li>
                <li><strong>ログ・アクセス情報：</strong>最大1年間</li>
                <li><strong>お問い合わせ情報：</strong>対応完了後最大3年間</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">7. 個人情報の安全管理</h2>
              <p>当社は、個人情報の漏洩・滅失・毀損を防止するため、以下の安全管理措置を実施しています。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>通信の暗号化（TLS/SSL）</li>
                <li>パスワードのハッシュ化（bcrypt）</li>
                <li>データベースのアクセス制御・暗号化</li>
                <li>定期的なセキュリティ診断の実施</li>
                <li>従業員への個人情報保護教育</li>
                <li>アクセスログの記録・監視</li>
                <li>インシデント発生時の迅速な対応体制の整備</li>
              </ul>
              <p className="mt-3">セキュリティインシデントが発生した場合は、法令に従い速やかにユーザーへ通知します。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">8. ユーザーの権利</h2>
              <p>ユーザーは、当社が保有する自己の個人情報について、以下の権利を有します。</p>
              <ul className="mt-3 space-y-2 list-disc list-inside text-black/60">
                <li><strong>開示請求：</strong>保有する個人情報の内容を確認する権利</li>
                <li><strong>訂正・追加・削除請求：</strong>不正確な情報の訂正または削除を求める権利</li>
                <li><strong>利用停止・消去請求：</strong>利用目的の範囲を超えた利用の停止を求める権利</li>
                <li><strong>データポータビリティ：</strong>一定の条件のもと、保有データを機械可読形式で取得する権利</li>
                <li><strong>苦情申立：</strong>個人情報保護委員会等の監督機関に苦情を申し立てる権利</li>
              </ul>
              <p className="mt-3">これらの権利を行使する場合は、下記お問い合わせ先にご連絡ください。本人確認書類の提出をお願いする場合があります。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">9. 未成年者のプライバシー</h2>
              <p>本サービスは13歳未満の方を対象としていません。13歳未満の方から意図せず個人情報を収集していることが判明した場合は、速やかに当該情報を削除します。18歳未満の方が本サービスを利用する場合は、保護者の同意が必要です。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">10. 国際データ転送</h2>
              <p>本サービスで収集した情報は、日本国内および海外のサーバーで処理・保存される場合があります。海外への個人情報の転送は、日本の個人情報保護法に定める適切な保護措置を講じたうえで行います。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">11. プライバシーポリシーの変更</h2>
              <p>当社は、法令の改正・サービス内容の変更・その他の事情に応じて、本ポリシーの内容を変更することがあります。重要な変更については、本サービス上での告知またはメールにてユーザーに通知します。変更後のポリシーは、本ページに掲載した時点から効力を生じるものとします。</p>
            </section>

            <section className="border-t border-black/8 pt-8">
              <h2 className="text-base font-semibold text-black mb-4">12. お問い合わせ</h2>
              <p>個人情報の取り扱いに関するご質問・苦情・請求については、下記窓口までご連絡ください。</p>
              <div className="mt-4 text-xs text-black/40 space-y-1">
                <p className="font-semibold text-black/50">SIN JAPAN AI LLC　個人情報保護担当</p>
                <p>〒243-0303 神奈川県愛甲郡愛川町中津7287</p>
                <p>メール：<a href="mailto:info@sinjapanai.com" className="hover:underline">info@sinjapanai.com</a></p>
                <p>ウェブサイト：<a href="https://sinjapanai.com" className="hover:underline">https://sinjapanai.com</a></p>
                <p className="mt-2 text-black/30">受付時間：平日 10:00〜18:00（日本時間）</p>
              </div>
            </section>

          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
}
