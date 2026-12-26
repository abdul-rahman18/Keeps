/** Repair the UTF-8 bytes Meta sometimes writes as escaped Latin-1 code points.
 * Only decode well-formed byte sequences when the string contains a strong
 * mojibake signal; ordinary Unicode and invalid byte sequences are preserved. */
export function repairExportText(value:string):string {
  if (!/[\u0080-\u009f]|[ÃÂ][\u0080-\u00bf]|\u00e0[\u00a0-\u00bf]{2}|[\u00d8-\u00db][\u00a0-\u00bf]/.test(value)) return value;
  const utf8 = /(?:[\u00c2-\u00df][\u0080-\u00bf]|[\u00e0-\u00ef][\u0080-\u00bf]{2}|[\u00f0-\u00f4][\u0080-\u00bf]{3})+/g;
  return value.replace(utf8, sequence => {
    try { return new TextDecoder('utf-8', {fatal:true}).decode(Uint8Array.from(sequence, c => c.charCodeAt(0))); }
    catch { return sequence; }
  });
}
