import type { Components } from "react-markdown";

export function preprocessAIContent(text: string): string {
  const lines = text.split("\n");
  const result: string[] = [];
  let inCodeBlock = false;

  for (const line of lines) {
    const trimmed = line.trimEnd();

    if (trimmed.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      result.push(line);
      continue;
    }
    if (inCodeBlock || trimmed.startsWith("    ") || trimmed.startsWith("\t")) {
      result.push(line);
      continue;
    }

    let out = "";
    let i = 0;
    let boldOpen = 0;

    while (i < trimmed.length) {
      if (trimmed[i] === "*" && trimmed[i + 1] === "*") {
        boldOpen++;
        out += "**";
        i += 2;
        continue;
      }
      const ch = trimmed[i];
      if ((ch === "。" || ch === "！" || ch === "？") && boldOpen % 2 === 0) {
        out += ch;
        const next = trimmed[i + 1];
        if (next && !"」』)）".includes(next)) {
          out += "\n\n";
        }
      } else {
        out += ch;
      }
      i++;
    }

    result.push(out);
  }
  return result.join("\n");
}

export const mdComponents: Components = {
  p: ({ children }) => <p className="mb-3 last:mb-0 leading-7 text-black/85">{children}</p>,
  h1: ({ children }) => <h1 className="text-lg font-bold mt-6 mb-3 text-black border-b border-black/10 pb-1">{children}</h1>,
  h2: ({ children }) => <h2 className="text-base font-bold mt-5 mb-2 text-black">{children}</h2>,
  h3: ({ children }) => <h3 className="text-sm font-semibold mt-4 mb-1.5 text-black">{children}</h3>,
  ul: ({ children }) => <ul className="mb-3 ml-4 space-y-1 list-disc list-outside">{children}</ul>,
  ol: ({ children }) => <ol className="mb-3 ml-4 space-y-1 list-decimal list-outside">{children}</ol>,
  li: ({ children }) => <li className="leading-7 text-black/85 pl-1">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-black">{children}</strong>,
  em: ({ children }) => <em className="italic text-black/80">{children}</em>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className="text-black underline underline-offset-2 hover:opacity-70 transition-opacity">
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-[3px] border-black/20 pl-4 my-3 text-black/60 italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-5 border-black/10" />,
  code: ({ children, className }) => {
    const isBlock = className?.includes("language-");
    if (isBlock) return <code className={className}>{children}</code>;
    return <code className="bg-black/6 text-black/80 px-1.5 py-0.5 rounded text-[0.8em] font-mono">{children}</code>;
  },
  pre: ({ children }) => (
    <pre className="bg-black/5 border border-black/8 rounded-xl p-4 overflow-x-auto my-3 text-xs font-mono leading-6 text-black/80">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto my-3">
      <table className="min-w-full text-sm border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-black/5">{children}</thead>,
  th: ({ children }) => <th className="px-3 py-2 text-left font-semibold text-black border border-black/10 text-xs">{children}</th>,
  td: ({ children }) => <td className="px-3 py-2 text-black/80 border border-black/10">{children}</td>,
};
