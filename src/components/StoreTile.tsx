import { countCodes, countAt, type StoreEntry } from '@/data/stores';
import { Link, routes } from '@/lib/router';
import { StoreLogo } from './StoreLogo';

export const StoreTile = ({ store, eager }: { store: StoreEntry; eager?: boolean }) => (
  <Link to={routes.store(store.domain)}>
    <span className="tile-logo">
      <StoreLogo name={store.name} domain={store.domain} eager={eager} />
    </span>
    <span className="n" data-none={!store.count || undefined}>
      {store.count ? countCodes(countAt(store)) : 'No codes now'}
    </span>
  </Link>
);
