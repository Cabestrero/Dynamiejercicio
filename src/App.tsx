import { useEffect, useState } from 'react';
import { initApp, useApp } from './state/store';
import { CharacterCreation } from './ui/CharacterCreation';
import { GameLayout } from './ui/GameLayout';
import { TitleScreen } from './ui/TitleScreen';

export default function App() {
  const game = useApp(s => s.game);
  const [creating, setCreating] = useState(false);
  useEffect(() => { void initApp(); }, []);
  useEffect(() => { if (game) setCreating(false); }, [game]);
  if (game) return <GameLayout game={game} />;
  if (creating) return <CharacterCreation onCancel={() => setCreating(false)} />;
  return <TitleScreen onNew={() => setCreating(true)} />;
}
