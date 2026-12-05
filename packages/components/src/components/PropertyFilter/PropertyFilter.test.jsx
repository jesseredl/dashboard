/*
Copyright 2026 The Tekton Authors
Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at
    http://www.apache.org/licenses/LICENSE-2.0
Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

import { fireEvent } from '@testing-library/react';

import { render } from '../../utils/test';
import PropertyFilter from './PropertyFilter';

const properties = [
  {
    key: 'pipelinesascode.tekton.dev/event-type',
    label: 'Event',
    values: ['pull_request', 'push']
  },
  { key: 'team', label: 'team', values: ['ci'] }
];

function renderFilter(props = {}) {
  const handlers = { onAdd: vi.fn(), onClear: vi.fn(), onRemove: vi.fn() };
  const result = render(
    <PropertyFilter properties={properties} {...handlers} {...props} />
  );
  return { ...result, ...handlers, input: result.getByRole('combobox') };
}

describe('PropertyFilter', () => {
  it('lists the properties when focused', () => {
    const { input, queryByRole } = renderFilter();
    fireEvent.focus(input);
    expect(queryByRole('option', { name: /Event/ })).toBeTruthy();
    expect(queryByRole('option', { name: 'team' })).toBeTruthy();
    expect(input.getAttribute('aria-expanded')).toEqual('true');
  });

  it('adds a property and value chosen from the menu', () => {
    const { getByRole, input, onAdd } = renderFilter();
    fireEvent.focus(input);
    fireEvent.mouseDown(getByRole('option', { name: /Event/ }));
    fireEvent.mouseDown(getByRole('option', { name: 'push' }));
    expect(onAdd).toHaveBeenCalledWith([
      'pipelinesascode.tekton.dev/event-type=push'
    ]);
  });

  it('adds a property typed by name with the keyboard', () => {
    const { input, onAdd } = renderFilter();
    fireEvent.change(input, { target: { value: 'event:pull' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onAdd).toHaveBeenCalledWith([
      'pipelinesascode.tekton.dev/event-type=pull_request'
    ]);
  });

  it('adds any label typed as labelKey:labelValue', () => {
    const { input, onAdd } = renderFilter();
    fireEvent.change(input, { target: { value: 'app.example.com/tier:web' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onAdd).toHaveBeenCalledWith(['app.example.com/tier=web']);
  });

  it('replaces an existing filter on the same label', () => {
    const { input, onAdd } = renderFilter({
      filters: ['team=ci', 'pipelinesascode.tekton.dev/event-type=push']
    });
    fireEvent.change(input, { target: { value: 'team:docs' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onAdd).toHaveBeenCalledWith([
      'pipelinesascode.tekton.dev/event-type=push',
      'team=docs'
    ]);
  });

  it('reports invalid and duplicate filters', () => {
    const { input, onAdd, queryByText } = renderFilter({
      filters: ['team=ci']
    });
    fireEvent.change(input, { target: { value: 'team:not valid' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(queryByText(/accepted label characters/)).toBeTruthy();

    fireEvent.change(input, { target: { value: 'team:ci' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(queryByText(/No duplicate filters allowed/)).toBeTruthy();

    fireEvent.change(input, { target: { value: 'just some text' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(queryByText(/accepted label characters/)).toBeTruthy();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('shows chips with friendly names and removes them', () => {
    const { getByText, input, onClear, onRemove } = renderFilter({
      filters: ['pipelinesascode.tekton.dev/event-type=push', 'team=ci']
    });
    expect(getByText('Event: push')).toBeTruthy();
    expect(getByText('team:ci')).toBeTruthy();

    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onRemove).toHaveBeenCalledWith('team=ci');

    fireEvent.click(getByText('Clear all'));
    expect(onClear).toHaveBeenCalled();
  });
});
