import { dragon } from './dragon';
import type { Exhibit } from './exhibit';
import { fireworks } from './fireworks';
import { galaxy } from './galaxy';
import { jellyfish } from './jellyfish';
import { peacock } from './peacock';
import { torii } from './torii';
import { TUNNELS } from './tunnels';

export const EXHIBITS: readonly Exhibit[] = [torii, jellyfish, dragon, fireworks, peacock, galaxy];

/** 見比べる単位でまとめた案。別のまとまりの案は一覧に混ぜない */
export const EXHIBIT_GROUPS: readonly (readonly Exhibit[])[] = [EXHIBITS, TUNNELS];
