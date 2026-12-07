import { useEffect } from 'react';
import { initStore, useApp } from './state/store';
import { Creation } from './ui/Creation';
import { GameShell } from './ui/GameShell';
import { Title } from './ui/Title';

export default function App() {
  const { view } = useApp();
  useEffect(() => { initStore(); }, []);
  return <div className="app">{view === 'titulo' ? <Title /> : view === 'creacion' ? <Creation /> : <GameShell />}</div>;
}
