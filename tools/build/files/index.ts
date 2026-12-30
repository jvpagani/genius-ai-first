import {
  copyFile as copy,
  mkdir,
  readFile as read,
  readdir,
  rm,
  stat,
  writeFile as write,
} from 'node:fs/promises';

import { createLimiter } from '@/tools/build/pool';

export const openFileLimit = 64;

const limited = createLimiter(openFileLimit);

export const copyFile = (source: string, target: string): Promise<void> =>
  limited(() => copy(source, target));

export const createFolder = async (path: string): Promise<void> => {
  await limited(() => mkdir(path, { recursive: true }));
};

export const fileVersion = async (path: string): Promise<string> => {
  const { ctimeNs, mtimeNs } = await limited(() => stat(path, { bigint: true }));
  return `${String(mtimeNs)}:${String(ctimeNs)}`;
};

export const listFolder = (path: string): Promise<string[]> =>
  limited(() => readdir(path, { recursive: true }));

export const readFile = (path: string): Promise<Buffer> => limited(() => read(path));

export const removePath = (path: string): Promise<void> =>
  limited(() => rm(path, { force: true, recursive: true }));

export const writeFile = (path: string, content: string): Promise<void> =>
  limited(() => write(path, content));
