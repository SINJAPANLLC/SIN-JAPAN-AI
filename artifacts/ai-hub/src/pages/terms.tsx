import { AppLayout } from "@/components/layout";
import { motion } from "framer-motion";

export default function Terms() {
  return (
    <AppLayout>
      <div className="container max-w-3xl mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="text-4xl font-bold tracking-tight text-black mb-3">利用規約</h1>
          <p className="text-sm text-black/40 mb-12">最終更新日：2025年6月1日</p>

          <div className="space-y-10 text-sm text-black/70 leading-relaxed">

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第1条（総則・適用）</h2>
              <p>本利用規約（以下「本規約」）は、SIN JAPAN AI LLC（以下「当社」）が運営・提供するAIプラットフォームサービス「SIN JAPAN AI」（以下「本サービス」）の利用に関する一切の条件を定めるものです。</p>
              <p className="mt-3">本サービスを利用するすべてのユーザー（以下「ユーザー」）は、本規約をよく読み、全条項に同意したうえでご利用ください。本サービスへのアクセスまたは利用をもって、ユーザーは本規約に同意したものとみなします。</p>
              <p className="mt-3">当社は必要に応じて本規約を変更することがあります。変更後の規約は、本サービス上に掲示した時点から効力を生じるものとし、ユーザーが変更後も本サービスを継続利用した場合は変更後の規約に同意したものとみなします。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第2条（利用登録）</h2>
              <p>本サービスの利用を希望する方は、当社の定める方法によって利用登録を申請し、当社がこれを承認することによって利用登録が完了します。</p>
              <p className="mt-3">当社は、以下の事由があると判断した場合、利用登録の申請を承認しないことがあります。承認しない理由については一切の開示義務を負いません。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>虚偽の事項を届け出た場合</li>
                <li>過去に本規約に違反したことがある者からの申請である場合</li>
                <li>未成年者・成年被後見人・被保佐人・被補助人のいずれかであり、法定代理人・後見人・保佐人・補助人の同意等を得ていない場合</li>
                <li>反社会的勢力等（暴力団、暴力団員、暴力団員準構成員、暴力団関係企業、総会屋等を含む）と何らかの関係を有すると当社が判断した場合</li>
                <li>その他、当社が利用登録を相当でないと判断した場合</li>
              </ul>
              <p className="mt-3">ユーザーはアカウントの登録情報を最新かつ正確な状態に保つ義務を負います。また、アカウントのパスワードを厳重に管理し、第三者に使用させないものとします。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第3条（クレジット・サブスクリプション）</h2>
              <p>本サービスは、AIコンテンツの生成に「クレジット」制度を採用しています。ユーザーは、サブスクリプションプランの選択またはクレジットの個別購入によりサービスを利用することができます。</p>
              <ul className="mt-3 space-y-2 list-disc list-inside text-black/60">
                <li>新規登録ユーザーには無料クレジットを付与する場合があります。</li>
                <li>クレジットは法定通貨、暗号通貨その他の財産的価値への換金はできません。</li>
                <li>クレジットの有効期限はプランまたは購入条件に定める期間とします。</li>
                <li>購入済みのクレジットおよびサブスクリプション料金は、法令に定める場合を除き返金しません。</li>
                <li>サブスクリプションは契約期間の末日に自動更新されます。自動更新を希望しない場合は、更新日の前日までにマイページより解約手続きを行ってください。</li>
                <li>当社は料金体系を変更する場合があります。変更は本サービス上で事前に告知します。</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第4条（AIサービスの利用・生成コンテンツ）</h2>
              <p>本サービスは、OpenAI、Anthropic、Google、その他のAIプロバイダーが提供するモデルを活用しています。AIが生成するコンテンツは確率的な性質を持ち、常に正確性・完全性を保証するものではありません。</p>
              <ul className="mt-3 space-y-2 list-disc list-inside text-black/60">
                <li>ユーザーは、AIが生成したコンテンツを自己の責任において利用するものとします。</li>
                <li>本サービスで生成されたコンテンツに関する著作権その他の知的財産権の帰属については、各AIプロバイダーの利用規約および日本の著作権法に従います。</li>
                <li>ユーザーが入力したプロンプト・データ（以下「入力データ」）は、サービス改善目的で利用される場合があります。機密情報や個人情報を入力データとして使用しないようにしてください。</li>
                <li>AIが生成した医療・法律・財務・投資に関する情報は参考情報にとどまり、専門家の判断に代わるものではありません。</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第5条（禁止事項）</h2>
              <p>ユーザーは、本サービスの利用にあたり、以下の行為をしてはなりません。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>法令または公序良俗に違反する行為</li>
                <li>犯罪行為または犯罪行為を助長・誘引する行為</li>
                <li>ヘイトスピーチ、差別的表現、性的搾取コンテンツの生成・拡散</li>
                <li>虚偽情報・フェイクニュースの意図的な生成・拡散</li>
                <li>他人の知的財産権・プライバシー権・肖像権を侵害する行為</li>
                <li>当社または第三者になりすます行為</li>
                <li>本サービスのシステムへの不正アクセス、リバースエンジニアリング、クローリング</li>
                <li>APIキーその他の認証情報の不正取得・共有・販売</li>
                <li>本サービスを商業目的で無断転用・再販売する行為</li>
                <li>スパム・フィッシング・マルウェア配布に本サービスを利用する行為</li>
                <li>未成年者の性的搾取に関連するコンテンツの生成</li>
                <li>選挙・政治活動への不正干渉を目的とするコンテンツの生成</li>
                <li>反社会的勢力への利益供与</li>
                <li>その他、当社が不適切と判断する行為</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第6条（知的財産権）</h2>
              <p>本サービスのコンテンツ（デザイン、テキスト、ロゴ、ソフトウェア等）に関する著作権その他の知的財産権は、当社または正当な権利者に帰属します。ユーザーは、当社の事前の書面による承諾なく、これらを複製・転載・改変・販売する行為を行ってはなりません。</p>
              <p className="mt-3">ユーザーが本サービスに提供したコンテンツ（プロンプト、アップロードデータ等）について、ユーザーは当社に対し、サービス改善・研究開発・品質向上を目的とした非独占的・無償の使用許諾を付与するものとします。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第7条（サービスの変更・停止・終了）</h2>
              <p>当社は、ユーザーへの事前通知を行ったうえで、本サービスの内容を変更し、または本サービスの提供を停止・終了することができます。ただし、緊急の場合は事前通知なく対応することがあります。</p>
              <p className="mt-3">以下の場合、当社は事前通知なく本サービスの全部または一部の提供を一時停止することがあります。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>システムの保守・点検・更新を行う場合</li>
                <li>地震・台風・火災・停電その他の不可抗力が生じた場合</li>
                <li>AIプロバイダー側の障害・仕様変更により本サービスの提供が困難となった場合</li>
                <li>サイバー攻撃・不正アクセスへの対応が必要な場合</li>
                <li>その他、当社が本サービスの提供が困難と判断した場合</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第8条（アカウントの停止・削除）</h2>
              <p>当社は、ユーザーが以下のいずれかに該当すると判断した場合、事前通知なくユーザーのアカウントの停止または削除を行うことができます。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>本規約のいずれかの条項に違反した場合</li>
                <li>登録情報に虚偽・不正が判明した場合</li>
                <li>支払いが滞納した場合</li>
                <li>反社会的勢力に該当することが判明した場合</li>
                <li>6か月以上サービスの利用がない場合</li>
                <li>その他、当社がアカウントの継続を不適切と判断した場合</li>
              </ul>
              <p className="mt-3">アカウント削除後、残余クレジットおよびデータは復元できません。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第9条（免責事項・損害賠償の制限）</h2>
              <p>当社は、本サービスの利用または利用不能に起因してユーザーに生じた損害（逸失利益、データ損失、業務中断等を含む）について、当社の故意または重大な過失による場合を除き、一切の責任を負いません。</p>
              <p className="mt-3">当社の責任が認められる場合であっても、当社の賠償責任はユーザーが直近3か月間に本サービスに対して支払った金額を上限とします。</p>
              <p className="mt-3">本サービスはAIを活用したサービスであり、生成されるコンテンツの正確性・適法性・完全性を保証するものではありません。ユーザーは自己の判断と責任においてAI生成コンテンツを利用するものとします。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第10条（個人情報の取り扱い）</h2>
              <p>当社は、本サービスの利用を通じて取得したユーザーの個人情報を、別途定める「プライバシーポリシー」に従い適切に取り扱います。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第11条（第三者サービス・外部リンク）</h2>
              <p>本サービスは、OpenRouter、Fal.ai、ElevenLabsその他の第三者サービスと連携しています。これらの第三者サービスの利用には、各サービスの利用規約・プライバシーポリシーが適用されます。当社はこれら第三者サービスの内容・可用性について責任を負いません。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第12条（準拠法・管轄裁判所）</h2>
              <p>本規約の解釈・適用は日本法に準拠します。本規約または本サービスに関連して生じた紛争については、横浜地方裁判所を第一審の専属的合意管轄裁判所とします。</p>
            </section>

            <section className="border-t border-black/8 pt-8">
              <p className="text-xs text-black/40 space-y-1">
                <span className="block font-semibold text-black/50">SIN JAPAN AI LLC</span>
                <span className="block">〒243-0303 神奈川県愛甲郡愛川町中津7287</span>
                <span className="block">お問い合わせ：<a href="mailto:info@sinjapanai.com" className="hover:underline">info@sinjapanai.com</a></span>
                <span className="block">ウェブサイト：<a href="https://sinjapanai.com" className="hover:underline">https://sinjapanai.com</a></span>
              </p>
            </section>

          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
}
