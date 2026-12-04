import { parse } from "yaml";
import raw from "../content/now.md?raw";

export interface NowItem {
  meta: string;
  title: string;
  text: string;
  href?: string;
  linkLabel?: string;
}

export function readNow(): NowItem[] {
  const match = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return [];
  const data = parse(match[1]) as { items?: NowItem[] };
  return data.items ?? [];
}
