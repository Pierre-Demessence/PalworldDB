import type { ReactElement } from 'react';

import { useEffect, useState } from 'react';

import { BasePlanner } from '@/components/BasePlanner';
import { CakeCalculator } from '@/components/CakeCalculator';
import { MultiJobCalculator } from '@/components/MultiJobCalculator';
import { OverallCalculator } from '@/components/OverallCalculator';
import { WorkerCalculator } from '@/components/WorkerCalculator';

type Route = 'worker' | 'multi' | 'overall' | 'cakes' | 'planner';

function useHashRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onHashChange = (): void => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  if (hash.startsWith('#/planner'))
    return 'planner';
  if (hash.startsWith('#/cakes'))
    return 'cakes';
  if (hash.startsWith('#/multi'))
    return 'multi';
  if (hash.startsWith('#/overall'))
    return 'overall';
  return 'worker';
}

function pageFor(route: Route): ReactElement {
  if (route === 'planner')
    return <BasePlanner />;
  if (route === 'cakes')
    return <CakeCalculator />;
  if (route === 'multi')
    return <MultiJobCalculator />;
  if (route === 'overall')
    return <OverallCalculator />;
  return <WorkerCalculator />;
}

export function App(): ReactElement {
  const route = useHashRoute();

  return (
    <main className={route === 'planner' ? 'app app-wide' : 'app'}>
      <nav className="topnav">
        <span className="brand">PalworldDB</span>
        <a href="#/" className={route === 'worker' ? 'active' : undefined}>Best Worker</a>
        <a href="#/multi" className={route === 'multi' ? 'active' : undefined}>Multi-Job</a>
        <a href="#/overall" className={route === 'overall' ? 'active' : undefined}>Overall</a>
        <a href="#/planner" className={route === 'planner' ? 'active' : undefined}>Base Planner</a>
        <a href="#/cakes" className={route === 'cakes' ? 'active' : undefined}>Cake Calculator</a>
      </nav>

      {pageFor(route)}
    </main>
  );
}
