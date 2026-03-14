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
          <p className="text-sm text-black/40 mb-12">最終更新日：2024年1月1日</p>

          <div className="space-y-10 text-sm text-black/70 leading-relaxed">
            <section>
              <h2 className="text-base font-semibold text-black mb-4">第1条（適用）</h2>
              <p>本利用規約（以下「本規約」）は、SIN JAPAN LLC（以下「当社」）が提供するAIサービス「SIN JAPAN AI」（以下「本サービス」）の利用に関する条件を定めるものです。ユーザーは本規約に同意のうえ、本サービスをご利用ください。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第2条（利用登録）</h2>
              <p>本サービスの利用を希望する方は、当社の定める方法によって利用登録を申請し、当社がこれを承認することによって利用登録が完了します。当社は、利用登録の申請者に以下の事由があると判断した場合、利用登録の申請を承認しないことがあります。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>虚偽の事項を届け出た場合</li>
                <li>本規約に違反したことがある者からの申請である場合</li>
                <li>その他、当社が利用登録を相当でないと判断した場合</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第3条（禁止事項）</h2>
              <p>ユーザーは、本サービスの利用にあたり、以下の行為をしてはなりません。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>法令または公序良俗に違反する行為</li>
                <li>犯罪行為に関連する行為</li>
                <li>当社のサーバーまたはネットワークの機能を破壊・妨害する行為</li>
                <li>本サービスの運営を妨害するおそれのある行為</li>
                <li>他のユーザーに関する個人情報等を収集または蓄積する行為</li>
                <li>不正アクセスをし、またはこれを試みる行為</li>
                <li>反社会的勢力に対して利益を供与する行為</li>
                <li>その他、当社が不適切と判断する行為</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第4条（サービスの提供の停止等）</h2>
              <p>当社は、以下のいずれかの事由があると判断した場合、ユーザーに事前に通知することなく本サービスの全部または一部の提供を停止または中断することができるものとします。</p>
              <ul className="mt-3 space-y-1 list-disc list-inside text-black/60">
                <li>本サービスにかかるコンピュータシステムの保守点検または更新を行う場合</li>
                <li>地震、落雷、火災、停電または天災などの不可抗力により、本サービスの提供が困難となった場合</li>
                <li>その他、当社が本サービスの提供が困難と判断した場合</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第5条（免責事項）</h2>
              <p>当社は、本サービスに関して、ユーザーと他のユーザーまたは第三者との間において生じた取引、連絡または紛争等について一切責任を負いません。</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-black mb-4">第6条（準拠法・裁判管轄）</h2>
              <p>本規約の解釈にあたっては、日本法を準拠法とします。本サービスに関して紛争が生じた場合には、当社の本店所在地を管轄する裁判所を専属的合意管轄とします。</p>
            </section>

            <section className="border-t border-black/8 pt-8">
              <p className="text-xs text-black/40">SIN JAPAN LLC<br />〒243-0303 神奈川県愛甲郡愛川町中津7287<br />info@sinjapan.jp</p>
            </section>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
}
