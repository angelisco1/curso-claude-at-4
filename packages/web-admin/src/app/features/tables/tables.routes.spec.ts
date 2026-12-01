import { TABLE_ROUTES } from './tables.routes'
import { routes } from '../../app.routes'
import { TableListComponent } from './pages/table-list/table-list.component'
import { TableFormComponent } from './pages/table-form/table-form.component'

async function load(path: string) {
  const route = TABLE_ROUTES.find(r => r.path === path)!
  return (route.loadComponent as () => Promise<unknown>)()
}

describe('TABLE_ROUTES', () => {
  it('"" carga el listado', async () => {
    expect(await load('')).toBe(TableListComponent)
  })

  it('"new" y ":id/edit" cargan el formulario', async () => {
    expect(await load('new')).toBe(TableFormComponent)
    expect(await load(':id/edit')).toBe(TableFormComponent)
  })

  it('app.routes registra "tables" bajo restaurants/:restaurantId', async () => {
    const restaurant = routes.flatMap(r => r.children ?? []).flatMap(r => r.children ?? [])
      .concat(routes.flatMap(r => r.children ?? []))
      .find(r => r.path === 'tables')
    expect(restaurant).toBeDefined()
    const loaded = await (restaurant!.loadChildren as () => Promise<unknown>)()
    expect(loaded).toBe(TABLE_ROUTES)
  })
})
