import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Hymn, HymnalCatalog } from './hymn.model';

export type CatalogStatus = 'loading' | 'ready' | 'error';

interface SearchEntry {
  hymn: Hymn;
  number: string;
  numberParts: string[];
  text: string;
}

const searchIndexes = new WeakMap<readonly Hymn[], readonly SearchEntry[]>();

@Injectable({ providedIn: 'root' })
export class HymnalService {
  readonly hymns = signal<readonly Hymn[]>([]);
  readonly status = signal<CatalogStatus>('loading');
  readonly error = signal('');
  readonly sourceUrl = signal('');

  constructor(private readonly http: HttpClient) {}

  async load(): Promise<void> {
    this.status.set('loading');
    this.error.set('');
    try {
      const catalog = await firstValueFrom(this.http.get<HymnalCatalog>('/data/hymns.json'));
      if (catalog.version !== 1 || !Array.isArray(catalog.hymns)) throw new Error('El catálogo no tiene el formato esperado.');
      const hymns = [...catalog.hymns].sort(compareHymnNumbers);
      prepareHymnSearch(hymns);
      this.hymns.set(hymns);
      this.sourceUrl.set(catalog.source.url);
      this.status.set('ready');
    } catch {
      this.error.set('No pudimos abrir el catálogo. Intenta cargarlo nuevamente.');
      this.status.set('error');
    }
  }

  find(id: string): Hymn | undefined { return this.hymns().find((hymn) => hymn.id === id); }
}

export function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim();
}

export function prepareHymnSearch(hymns: readonly Hymn[]): void {
  searchIndexes.set(hymns, hymns.map((hymn) => ({
    hymn,
    number: normalizeSearch(hymn.number).replace(/[\s.-]/g, ''),
    numberParts: hymn.number.match(/\d+/g) ?? [],
    text: normalizeSearch(`${hymn.title} ${hymn.verses.flatMap((verse) => verse.lines).join(' ')}`)
  })));
}

export function filterHymns(hymns: readonly Hymn[], query: string): Hymn[] {
  const term = normalizeSearch(query);
  if (!term) return [...hymns];
  const index = searchIndexes.get(hymns) ?? (prepareHymnSearch(hymns), searchIndexes.get(hymns)!);
  const compact = term.replace(/[\s.-]/g, '');
  const numberQuery = /^(\d+)([a-z])?$/.exec(compact);
  if (numberQuery) {
    const [, digits, variant] = numberQuery;
    return index.filter(({ number, numberParts }) => variant ? number.startsWith(`${digits}${variant}`) : numberParts.includes(digits)).map(({ hymn }) => hymn);
  }
  return index.filter(({ text }) => text.includes(term)).map(({ hymn }) => hymn);
}

export function compareHymnNumbers(a: Hymn, b: Hymn): number {
  const numA = Number(a.number.match(/\d+/)?.[0] ?? 0);
  const numB = Number(b.number.match(/\d+/)?.[0] ?? 0);
  if (numA !== numB) return numA - numB;
  return a.number.localeCompare(b.number, 'es', { numeric: true });
}
