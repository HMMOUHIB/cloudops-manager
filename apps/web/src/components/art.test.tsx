import { artForServer } from './art';

it.each([
  ['ecom-db-01', 'database'],
  ['analytics-etl-01', 'chip'],
  ['k8s-node-3', 'container'],
  ['ecom-web-01', 'server'],
  ['feedback-web', 'server'],
])('%s looks like a %s', (name, art) => {
  expect(artForServer(name)).toBe(art);
});
