import type { ScenarioParameters } from '../domain/scenario';
import type { ExplorerState, Parameters } from '../state/explorerState';
import { required } from '../ui/dom';
import { oneIn, percent } from '../ui/format';
import { BoundSlider, LinearScale, LogScale, type SliderScale } from '../ui/slider';

interface SliderSpec {
  readonly key: keyof ScenarioParameters;
  readonly scale: SliderScale;
  readonly format: (value: number) => string;
}

const MINIMUM_ACCURACY = 0.05;

const SLIDERS: readonly SliderSpec[] = [
  { key: 'prevalence', scale: new LogScale(0.0001, 0.5), format: (value) => `хворіє ${oneIn(value)}` },
  { key: 'sensitivity', scale: new LinearScale(MINIMUM_ACCURACY, 1), format: percent },
  { key: 'specificity', scale: new LinearScale(MINIMUM_ACCURACY, 1), format: percent },
];

export class ParameterControls {
  constructor(root: HTMLElement, state: ExplorerState) {
    SLIDERS.forEach((spec) => ParameterControls.bindSlider(root, state, spec));
    ParameterControls.bindTestPicker(root, state);
  }

  private static bindSlider(root: HTMLElement, state: ExplorerState, spec: SliderSpec): void {
    const input = required<HTMLInputElement>(root, `input[data-parameter="${spec.key}"]`);
    const output = root.querySelector<HTMLOutputElement>(`output[data-parameter="${spec.key}"]`);
    new BoundSlider<Parameters>(input, output, spec.scale, spec.format, state.parameters, {
      read: (parameters) => parameters[spec.key],
      write: (value) => state.change({ [spec.key]: value }),
    });
  }

  private static bindTestPicker(root: HTMLElement, state: ExplorerState): void {
    const picker = required<HTMLSelectElement>(root, 'select[data-parameter="test"]');
    picker.replaceChildren(
      ...state.catalog.tests.map((test) => {
        const option = document.createElement('option');
        option.value = test.id;
        option.textContent = test.name;
        return option;
      }),
    );
    picker.addEventListener('change', () => state.selectTest(state.catalog.test(picker.value)));
    state.parameters.subscribe((parameters) => {
      picker.value = parameters.testId;
    });
  }
}
