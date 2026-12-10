export const commitTypes = [
  'build',
  'chore',
  'ci',
  'docs',
  'feat',
  'fix',
  'perf',
  'refactor',
  'revert',
  'style',
  'test',
] as const;

const maxHeaderLength = 100;

const automaticHeader = /^(?:Merge |Revert "|Reapply "|fixup! |squash! |amend! )/;

const headerPattern =
  /^(?<type>[^\s():!]+)(?:\((?<scope>[^()]*)\))?(?<breaking>!)?:(?<spacing>\s*)(?<description>.*)$/;

const scopePattern = /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/;

const scissorsLine = /^# -+ >8 -+$/;

export const commitMessageGuide = [
  'Formato: tipo(escopo opcional)!: descrição em pt-BR',
  `Tipos: ${commitTypes.join(', ')}`,
  'Exemplo: feat(clientes): adiciona carrossel de marcas na home',
].join('\n');

const meaningfulLines = (message: string): string[] => {
  const lines = message.replaceAll('\r\n', '\n').split('\n');
  const scissors = lines.findIndex((line) => scissorsLine.test(line));
  const content = (scissors === -1 ? lines : lines.slice(0, scissors))
    .filter((line) => !line.startsWith('#'))
    .map((line) => line.trimEnd());

  while (content.at(-1) === '') {
    content.pop();
  }

  while (content[0] === '') {
    content.shift();
  }

  return content;
};

const isCommitType = (value: string): boolean => commitTypes.some((type) => type === value);

const checkHeader = (header: string): string[] => {
  const groups = headerPattern.exec(header)?.groups;

  if (groups === undefined) {
    return [`Cabeçalho "${header}" fora do formato "tipo(escopo opcional)!: descrição".`];
  }

  const { description = '', scope, spacing = '', type = '' } = groups;
  const problems: string[] = [];

  if (!isCommitType(type)) {
    problems.push(
      `Tipo "${type}" inválido. Use um destes, em minúsculas: ${commitTypes.join(', ')}.`,
    );
  }

  if (scope !== undefined && !scopePattern.test(scope)) {
    problems.push(
      `Escopo "${scope}" inválido. Use kebab-case minúsculo, sem espaços (ex.: "clientes").`,
    );
  }

  if (description.trim() === '') {
    problems.push('Informe a descrição após "tipo: ".');
  } else if (spacing !== ' ') {
    problems.push('Use exatamente um espaço entre os dois-pontos e a descrição.');
  }

  if (description.endsWith('.')) {
    problems.push('Não termine a descrição com ponto final.');
  }

  if (header.length > maxHeaderLength) {
    problems.push(
      `Cabeçalho com ${String(header.length)} caracteres; o máximo é ${String(maxHeaderLength)}.`,
    );
  }

  return problems;
};

export const validateCommitMessage = (message: string): string[] => {
  const [header, separator] = meaningfulLines(message);

  if (header === undefined) {
    return ['Mensagem de commit vazia.'];
  }

  if (automaticHeader.test(header)) {
    return [];
  }

  const problems = checkHeader(header);

  return separator !== undefined && separator !== ''
    ? [...problems, 'Separe o cabeçalho do corpo com uma linha em branco.']
    : problems;
};
