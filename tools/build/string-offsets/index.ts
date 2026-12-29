export interface LocatedText {
  offsets: readonly number[];
  text: string;
}

const escapePattern =
  /\\(?:u\{([\da-f]+)\}|u([\da-f]{4})|x([\da-f]{2})|(\r\n|[\n\r\u2028\u2029])|([\s\S]))/iy;

const simpleEscapes: Readonly<Record<string, string>> = {
  0: '\0',
  b: '\b',
  f: '\f',
  n: '\n',
  r: '\r',
  t: '\t',
  v: '\v',
};

const unescape = ([, point, unicode, hexadecimal, newline, literal]: RegExpExecArray): string => {
  const code = point ?? unicode ?? hexadecimal;

  if (code !== undefined) {
    return String.fromCodePoint(Number.parseInt(code, 16));
  }
  return newline === undefined ? (simpleEscapes[literal ?? ''] ?? literal ?? '') : '';
};

export const locateRaw = (raw: string): LocatedText => ({
  offsets: Array.from({ length: raw.length }, (_value, index) => index),
  text: raw,
});

export const locateCooked = (raw: string): LocatedText => {
  const offsets: number[] = [];
  let text = '';
  let index = 0;

  while (index < raw.length) {
    escapePattern.lastIndex = index;
    const match = escapePattern.exec(raw);
    const value = match === null ? raw.charAt(index) : unescape(match);
    offsets.push(...Array<number>(value.length).fill(index));
    text += value;
    index += match === null ? 1 : match[0].length;
  }

  return { offsets, text };
};
