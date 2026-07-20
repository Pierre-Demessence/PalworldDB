import type { ReactElement } from 'react';

import { useEffect, useState } from 'react';

import { CakeCalculator } from '@/components/CakeCalculator';
import { WorkerCalculator } from '@/components/WorkerCalculator';

type Route = 'worker' | 'cakes';

function useHashRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onHashChange = (): void => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  return hash.startsWith('#/cakes') ? 'cakes' : 'worker';
}

export function App(): ReactElement {
  const route = useHashRoute();

  return (
    <main className="app">
      <nav className="topnav">
        <span className="brand">PalworldDB</span>
        <a href="#/" className={route === 'worker' ? 'active' : undefined}>Best Worker</a>
        <a href="#/cakes" className={route === 'cakes' ? 'active' : undefined}>Cake Calculator</a>
      </nav>

      {route === 'cakes' ? <CakeCalculator /> : <WorkerCalculator />}
    </main>
  );
}
