/** 値に含まれる < で script 要素が途中で閉じないように、JSON の文字列を変換する */
export const escapeJsonLd = (json: string) => json.replace(/</g, "\\u003c")
