import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { CrudPage, type CrudPageProps } from './crud-page';
import { ToastProvider } from './ui/toast';

interface Row {
  id: string;
  name: string;
}

const page = (items: Row[]) => ({ items, meta: { page: 1, limit: 15, total: items.length, totalPages: 1 } });
const reply = (status: number, body: unknown) =>
  Promise.resolve({ ok: status < 300, status, statusText: 'x', json: () => Promise.resolve(body) } as Response);

function setup(overrides: Partial<CrudPageProps<Row>> = {}, fetchImpl?: (url: string, init?: RequestInit) => Promise<Response>) {
  const fetchMock = jest.fn(fetchImpl ?? (() => reply(200, page([{ id: '1', name: 'Alpha' }, { id: '2', name: 'Beta' }]))));
  global.fetch = fetchMock as never;
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <ToastProvider>
        <CrudPage<Row>
          title="Widgets"
          description="All widgets"
          path="/widgets"
          entity="widget"
          defaultSort={{ sortBy: 'name', order: 'asc' }}
          canCreate
          canEdit
          canDelete
          columns={[{ header: 'Name', sortKey: 'name', cell: (r) => r.name }]}
          fields={[{ name: 'name', label: 'Name', type: 'text', required: true }]}
          {...overrides}
        />
      </ToastProvider>
    </SWRConfig>,
  );
  return fetchMock;
}

// jsdom does not implement <dialog>.showModal
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
});

describe('CrudPage', () => {
  it('lists rows from the API (server-side paginated, sorted request)', async () => {
    const fetchMock = setup();
    expect(await screen.findByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('/api/proxy/widgets?');
    expect(url).toContain('page=1');
    expect(url).toContain('limit=15');
    expect(url).toContain('sortBy=name');
    expect(url).toContain('order=asc');
  });

  it('shows a loading skeleton first', () => {
    setup({}, () => new Promise(() => undefined));
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('hides create / edit / delete controls for a read-only role', async () => {
    setup({ canCreate: false, canEdit: false, canDelete: false });
    await screen.findByText('Alpha');
    expect(screen.queryByRole('button', { name: /New widget/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Edit widget/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Delete widget/ })).not.toBeInTheDocument();
  });

  it('shows the controls for a role that can write', async () => {
    setup();
    await screen.findByText('Alpha');
    expect(screen.getByRole('button', { name: /New widget/ })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Edit widget' })).toHaveLength(2);
  });

  it('shows an empty state with a call to action', async () => {
    setup({ emptyHint: 'Nothing here yet.' }, () => reply(200, page([])));
    expect(await screen.findByText('No widget yet')).toBeInTheDocument();
    expect(screen.getByText('Nothing here yet.')).toBeInTheDocument();
  });

  it('shows an error state with retry when the API fails (500)', async () => {
    setup({}, () => reply(500, { message: 'boom' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong on the server');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('shows the access-denied state on 403', async () => {
    setup({}, () => reply(403, { message: 'Forbidden' }));
    expect(await screen.findByText('Access denied')).toBeInTheDocument();
  });

  it('validates required fields locally before sending anything', async () => {
    const fetchMock = setup();
    const user = userEvent.setup();
    await screen.findByText('Alpha');
    await user.click(screen.getByRole('button', { name: /New widget/ }));
    await user.click(screen.getByRole('button', { name: 'Create widget' }));
    expect(await screen.findByText('This field is required.')).toBeInTheDocument();
    expect(fetchMock.mock.calls.every(([, init]) => (init as RequestInit)?.method !== 'POST')).toBe(true);
  });

  it('maps a backend 422 onto the matching field', async () => {
    setup({}, (url, init) =>
      init?.method === 'POST'
        ? reply(422, { message: 'Validation failed', errors: ['name must be longer than or equal to 2 characters'] })
        : reply(200, page([])),
    );
    const user = userEvent.setup();
    await screen.findByText('No widget yet');
    await user.click(screen.getAllByRole('button', { name: /New widget/ })[0]);
    await user.type(screen.getByLabelText('Name'), 'x');
    await user.click(screen.getByRole('button', { name: 'Create widget' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Must be longer than or equal to 2 characters');
  });

  it('posts the form and reloads the list on success', async () => {
    let created = false;
    const fetchMock = setup({}, (url, init) => {
      if (init?.method === 'POST') {
        created = true;
        return reply(201, { id: '3', name: 'Gamma' });
      }
      return reply(200, page(created ? [{ id: '3', name: 'Gamma' }] : [{ id: '1', name: 'Alpha' }]));
    });
    const user = userEvent.setup();
    await screen.findByText('Alpha');
    await user.click(screen.getByRole('button', { name: /New widget/ }));
    await user.type(screen.getByLabelText('Name'), 'Gamma');
    await user.click(screen.getByRole('button', { name: 'Create widget' }));
    expect(await screen.findByText('Gamma')).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([, init]) => (init as RequestInit)?.method === 'POST')!;
    expect(JSON.parse((post[1] as RequestInit).body as string)).toEqual({ name: 'Gamma' });
    await waitFor(() => expect(screen.getByText('Widget created')).toBeInTheDocument());
  });
});
