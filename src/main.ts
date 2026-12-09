import { Catalog, HYPOTHETICAL_TEST } from './data/catalog';
import { CrowdSection } from './sections/crowdSection';
import { CurveSection } from './sections/curveSection';
import { FrequencySection } from './sections/frequencySection';
import { HookSection } from './sections/hookSection';
import { Narrator } from './sections/narrator';
import { ExplorerState } from './state/explorerState';
import { required, TextBinder } from './ui/dom';
import { Motion } from './ui/motion';
import { applyTheme } from './ui/theme';
import { Tooltip } from './ui/tooltip';
import './styles.css';

async function start(): Promise<void> {
  applyTheme(document.documentElement);
  const catalog = await Catalog.load(import.meta.env.BASE_URL);
  const state = new ExplorerState(catalog, HYPOTHETICAL_TEST);
  const motion = new Motion();
  const tooltip = new Tooltip(document.body);
  new HookSection(required(document, '#hook'), state, motion);
  new CrowdSection(required(document, '#crowd'), state, tooltip, motion);
  new FrequencySection(required(document, '#frequencies'), state, motion);
  new CurveSection(required(document, '#curve'), state, tooltip, motion);
  new Narrator(state, new TextBinder(document));
}

start().catch((error: unknown) => {
  const banner = required<HTMLElement>(document, '#load-error');
  banner.hidden = false;
  banner.textContent = `Не вдалося завантажити дані: ${error instanceof Error ? error.message : String(error)}`;
});
