/** 纯文本与 ProseMirror 位置的映射，供修订层计算最小改动区间。 */
export interface TextWithPositions {
  text: string;
  positions: number[];
}

export function flattenTextWithPositions(
  doc: { descendants: (cb: (node: any, pos: number) => boolean | void) => void },
): TextWithPositions {
  const text: string[] = [];
  const positions: number[] = [];
  doc.descendants((node: any, pos: number) => {
    if (node.isText && node.text) {
      for (let i = 0; i < node.text.length; i += 1) {
        text.push(node.text[i]);
        positions.push(pos + i);
      }
    }
    return true;
  });
  return { text: text.join(''), positions };
}

export interface RevisionDiff {
  prefix: number;
  deletedText: string;
  insertedText: string;
  /** 新文档中的插入/删除锚点位置（ProseMirror 绝对位置）。 */
  insertFrom: number | null;
  insertTo: number | null;
}

/** 计算两次文档文本之间的最小插入/删除区间及新文档锚点位置。 */
export function computeRevisionDiff(
  before: TextWithPositions,
  after: TextWithPositions,
): RevisionDiff | null {
  const minLen = Math.min(before.text.length, after.text.length);
  let prefix = 0;
  while (prefix < minLen && before.text[prefix] === after.text[prefix]) prefix += 1;
  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    before.text[before.text.length - 1 - suffix] === after.text[after.text.length - 1 - suffix]
  ) suffix += 1;

  const deletedText = before.text.slice(prefix, before.text.length - suffix);
  const insertedText = after.text.slice(prefix, after.text.length - suffix);
  if (!deletedText && !insertedText) return null;

  const insertFrom = after.positions[prefix] ?? null;
  const insertTo = insertedText.length > 0
    ? (after.positions[prefix + insertedText.length - 1] ?? null)
    : insertFrom;
  return {
    prefix,
    deletedText,
    insertedText,
    insertFrom,
    insertTo: insertTo != null ? insertTo + 1 : null,
  };
}
