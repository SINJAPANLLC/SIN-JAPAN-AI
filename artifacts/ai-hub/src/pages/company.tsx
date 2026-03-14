import { AppLayout } from "@/components/layout";
import { motion } from "framer-motion";

export default function Company() {
  return (
    <AppLayout>
      <div className="container max-w-3xl mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="text-4xl font-bold tracking-tight text-black mb-12">会社情報</h1>

          <div className="space-y-10">
            <section className="border-b border-black/8 pb-10">
              <h2 className="text-sm font-semibold text-black/40 uppercase tracking-widest mb-6">基本情報</h2>
              <dl className="space-y-5">
                <div className="flex gap-8">
                  <dt className="w-36 flex-shrink-0 text-sm text-black/40">会社名</dt>
                  <dd className="text-sm text-black">SIN JAPAN LLC</dd>
                </div>
                <div className="flex gap-8">
                  <dt className="w-36 flex-shrink-0 text-sm text-black/40">所在地</dt>
                  <dd className="text-sm text-black">〒243-0303　神奈川県愛甲郡愛川町中津7287</dd>
                </div>
                <div className="flex gap-8">
                  <dt className="w-36 flex-shrink-0 text-sm text-black/40">TEL</dt>
                  <dd className="text-sm text-black">
                    <a href="tel:0462122325" className="hover:underline">046-212-2325</a>
                  </dd>
                </div>
                <div className="flex gap-8">
                  <dt className="w-36 flex-shrink-0 text-sm text-black/40">FAX</dt>
                  <dd className="text-sm text-black">046-212-2326</dd>
                </div>
                <div className="flex gap-8">
                  <dt className="w-36 flex-shrink-0 text-sm text-black/40">Mail</dt>
                  <dd className="text-sm text-black">
                    <a href="mailto:info@sinjapan.jp" className="hover:underline">info@sinjapan.jp</a>
                  </dd>
                </div>
              </dl>
            </section>

            <section className="border-b border-black/8 pb-10">
              <h2 className="text-sm font-semibold text-black/40 uppercase tracking-widest mb-6">ミッション</h2>
              <p className="text-sm text-black/70 leading-relaxed">
                SIN JAPAN AI は、世界最先端のAI技術を誰もが手軽に使えるプラットフォームを提供します。
                ChatGPT・Claude・Gemini・Grokをはじめとする多様なAIモデルを一つのインターフェースに集約し、
                チャット・画像生成・動画生成・AIエージェントまで、あらゆるAI体験を日本から発信します。
              </p>
            </section>

            <section>
              <h2 className="text-sm font-semibold text-black/40 uppercase tracking-widest mb-6">サービス</h2>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { name: "チャット", desc: "GPT・Claude・Gemini 等、主要LLMに対応" },
                  { name: "画像生成", desc: "DALL-E・Stable Diffusion・FLUX 等" },
                  { name: "動画生成", desc: "Sora・Kling・Runway 等" },
                  { name: "AIエージェント", desc: "リサーチ・SEO・セールス等の自律AIエージェント" },
                ].map((s) => (
                  <div key={s.name} className="rounded-xl border border-black/8 p-5">
                    <p className="text-sm font-semibold text-black mb-1">{s.name}</p>
                    <p className="text-xs text-black/40 leading-relaxed">{s.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
}
