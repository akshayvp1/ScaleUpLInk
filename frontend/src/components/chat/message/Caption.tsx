/** Optional caption shown under an attachment or shared card. */
export function Caption({ text }: { text?: string }) {
  return text ? <p className="whitespace-pre-wrap">{text}</p> : null;
}
