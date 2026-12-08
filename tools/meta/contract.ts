import type { Platform } from "#tools/meta/platforms.ts";
import type { Product } from "#tools/meta/products.ts";

export interface ClientMeta {
  readonly brandColors: Readonly<Record<string, string>>;
  readonly channels: readonly string[];
  readonly name: string;
  readonly platforms: readonly Platform[];
}

export interface ScriptMeta {
  readonly author: string;
  readonly date: string;
  readonly description: string;
  readonly platform: Platform;
  readonly product: Product;
  readonly status: ScriptStatus;
  readonly targetPages: readonly string[];
  readonly ticket: string;
}

export type ScriptStatus = (typeof scriptStatuses)[number];

export const brandColor = /^#[0-9a-f]{6}$/u;

export const githubUser =
  /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/u;

export const isoDate = /^\d{4}-\d{2}-\d{2}$/u;

export const kebabCase = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export const scriptStatuses = ["active", "draft", "inactive"] as const;

export const ticket = /^[A-Z][A-Z0-9]+-[0-9]+$/u;
