import { parse } from "yaml";
import raw from "../content/now.md?raw";

export interface NowLink {
  href: string;
  label: string;
}

export interface NowItem {
  meta: string;
  title: string;
  text: string;
  href?: string;
  linkLabel?: string;
  links?: NowLink[];
}

export function nowLinks(item: NowItem): NowLink[] {
  if (item.links?.length) return item.links;
  if (item.href && item.linkLabel) return [{ href: item.href, label: item.linkLabel }];
  return [];
}

export function readNow(): NowItem[] {
  const match = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return [];
  const data = parse(match[1]) as { items?: NowItem[] };
  return data.items ?? [];
}
