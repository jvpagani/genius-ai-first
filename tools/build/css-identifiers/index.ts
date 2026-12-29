export const cssIdentifier = String.raw`(?:\\(?:[0-9a-fA-F]{1,6}\s?|[^\n0-9a-fA-F])|[\w-]|[^\x00-\x7f\uffff])+`;

export const decodeCssIdentifier = (identifier: string): string =>
  identifier.replaceAll(
    /\\(?:([0-9a-fA-F]{1,6})\s?|([^\n]))/gu,
    (_match, hexadecimal: string | undefined, literal: string | undefined) =>
      hexadecimal === undefined
        ? (literal ?? '')
        : String.fromCodePoint(Number.parseInt(hexadecimal, 16)),
  );
