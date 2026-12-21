import { HOME_PATH } from "@etape/session";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  type AnyRouter,
  type RouteComponent,
} from "@tanstack/react-router";
import { render } from "@testing-library/react";

interface RenderWithRouterResult {
  router: AnyRouter;
  queryClient: QueryClient;
}

/** Pour les tests : un écran à l'accueil, et d'autres aux chemins de `routes`. Le premier rendu est asynchrone. */
export function renderWithRouter(
  Home: RouteComponent,
  {
    queryClient = new QueryClient(),
    routes = {},
  }: { queryClient?: QueryClient; routes?: Record<string, RouteComponent> } = {},
): RenderWithRouterResult {
  const rootRoute = createRootRoute();
  const children = Object.entries({ [HOME_PATH]: Home, ...routes }).map(([path, component]) =>
    createRoute({ getParentRoute: () => rootRoute, path, component }),
  );
  const router = createRouter({
    routeTree: rootRoute.addChildren(children),
    history: createMemoryHistory(),
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { router, queryClient };
}
