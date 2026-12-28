/** Normalisasi teks soal yang dipakai bersama oleh koreksi tersimpan dan identitas soal. */

/**
 * Samakan penulisan tanda hitung dan pisahkan dengan spasi. Tanda yang juga dipakai sebagai
 * tanda baca (- : / x) hanya dihitung bila mengapit angka, jadi "ke-4" dan "kupu-kupu" aman.
 */
function spaceOutMath(text: string): string {
  return text
    .replace(/[–—−]/g, '-')
    .replace(/(?<=[\d)]\s*)[x×*·](?=\s*[\d(√-])/g, ' × ')
    .replace(/(?<=[\d)]\s*)[:/÷](?=\s*[\d(√-])/g, ' ÷ ')
    .replace(/(?<=[\d)%]\s*|(?<!\p{L})\p{L}\s+)-(?=\s*[\d(√]|\s+\p{L}(?!\p{L}))/gu, ' − ')
    .replace(/(?<=^|[\s(])-(?=\d)/g, ' − ')
    .replace(/(?<=\d)!/g, ' ! ')
    .replace(/=(?=[\s?.…_]*$)/, ' ')
    .replace(/[+^√%=<>≤≥]/g, ' $& ')
    .replace(/\(([^()]*[+−×÷^][^()]*)\)/g, ' ( $1 ) ');
}

export function normalizeQuestionText(text: string): string {
  return spaceOutMath((text || '').trim().toLowerCase())
    .replace(/\((?! )|(?<! )\)|[^\p{L}\p{N}\s+−×÷^√%=<>≤≥!()]|(?<!\d\s*)!/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
