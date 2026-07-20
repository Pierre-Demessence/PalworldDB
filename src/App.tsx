import type { ReactElement } from 'react';

import { useEffect, useState } from 'react';

import { CakeCalculator } from '@/components/CakeCalculator';
import { MultiJobCalculator } from '@/components/MultiJobCalculator';
import { WorkerCalculator } from '@/components/WorkerCalculator';

type Route = 'worker' | 'multi' | 'cakes';

function useHashRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onHashChange = (): void => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  if (hash.startsWith('#/cakes'))
    return 'cakes';
  if (hash.startsWith('#/multi'))
    return 'multi';
  return 'worker';
}

function pageFor(route: Route): ReactElement {
  if (route === 'cakes')
    return <CakeCalculator />;
  if (route === 'multi')
    return <MultiJobCalculator />;
  return <WorkerCalculator />;
}

export function App(): ReactElement {
  const route = useHashRoute();

  return (
    <main className="app">
      <nav className="topnav">
        <span className="brand">PalworldDB</span>
        <a href="#/" className={route === 'worker' ? 'active' : undefined}>Best Worker</a>
        <a href="#/multi" className={route === 'multi' ? 'active' : undefined}>Multi-Job</a>
        <a href="#/cakes" className={route === 'cakes' ? 'active' : undefined}>Cake Calculator</a>
      </nav>

      {pageFor(route)}
    </main>
  );
}
