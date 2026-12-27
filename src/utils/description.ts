const MIN_LENGTH = 25
const MAX_LENGTH = 120

/** 段落の Markdown から、表示される文字だけを取り出す */
const toPlainText = (paragraph: string) =>
  paragraph
    .replace(/~~.*?~~/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|`/g, "")
    .replace(/\\$/gm, "")
    .replace(/\s*\n\s*/g, "")
    .trim()

const isText = (block: string) =>
  // 見出し・画像・HTML・引用・リスト・import・MDX の式で始まるブロックは段落として扱わない
  !/^(#|!\[|<|>|[-*+] |\d+\. |import |\{|※)/.test(block) &&
  // リンクだけの段落
  !/^\[[^\]]*\]\([^)]*\)$/.test(block)

/**
 * 記事の説明文として、本文の最初の段落を返す。
 * スペース番号だけのような短い段落は、内容の説明にならないため次の段落を使う。
 */
export function describe(body = ""): string | undefined {
  const text = body
    .replace(/<!--[\s\S]*?-->/g, "")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block && isText(block))
    .map(toPlainText)
    .find((paragraph) => paragraph.length >= MIN_LENGTH)
  return text && text.length > MAX_LENGTH
    ? `${text.slice(0, MAX_LENGTH - 1)}…`
    : text
}
