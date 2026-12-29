import { type NodePath, parseSync, type types } from '@babel/core';

export const parseBundle = (code: string): types.File => {
  const ast = parseSync(code, {
    babelrc: false,
    browserslistConfigFile: false,
    configFile: false,
    sourceType: 'script',
  });

  if (ast === null) {
    throw new Error('Não foi possível analisar o bundle para tratar as classes tw:.');
  }

  return ast;
};

export const isStringRaw = (path: NodePath): path is NodePath<types.TaggedTemplateExpression> => {
  if (!path.isTaggedTemplateExpression()) {
    return false;
  }

  const tag = path.get('tag');

  return (
    tag.isMemberExpression() &&
    tag.get('object').isIdentifier({ name: 'String' }) &&
    tag.get('property').isIdentifier({ name: 'raw' })
  );
};
