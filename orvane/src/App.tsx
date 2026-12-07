import { useEffect } from 'react';
import { initStore, useApp } from './state/store';
import { Creation } from './ui/Creation';
import { Sheet } from './ui/Sheet';
import { Title } from './ui/Title';
import { World } from './ui/World';
import { Story } from './ui/Story';

export default function App() {
  const { view } = useApp();
  useEffect(() => { initStore(); }, []);
  return <div className="app">{view === 'titulo' ? <Title /> : view === 'creacion' ? <Creation /> : view === 'mundo' ? <World /> : view === 'historia' ? <Story /> : <Sheet />}</div>;
}
