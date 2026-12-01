import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Root } from './app/Root';
import './styles/theme.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/map.css';
import './styles/map-4k.css';
import './styles/economy.css';
import './styles/combat.css';
import './styles/menu.css';
import './styles/polish.css';
import './styles/sidebar.css';
import './styles/navigation.css';
import './styles/header.css';
import './styles/maptip.css';
import './styles/decrees.css';
import './styles/archive.css';
import './styles/title.css';
import './styles/sidepanel.css';
import './styles/provinces.css';
import './styles/navrail-art.css';
import './styles/army.css';
import './styles/diplomacy.css';
import './styles/events.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing');

createRoot(root).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
