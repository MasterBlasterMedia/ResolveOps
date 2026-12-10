# React architecture

[App.tsx](../../frontend/src/app/App.tsx) creates the theme, resolves the session, and chooses the authenticated shell or sign-in page. Business pages are lazy-loaded through React Router. React functional components own transient interface state such as selected records, open dialogs, filters, and theme preference.

[Shell.tsx](../../frontend/src/layouts/Shell.tsx) provides responsive navigation, breadcrumbs, ticket search, notification polling, and account actions. Navigation reflects the current role, but these checks only improve usability. Every operation is separately authorized by the Java service.

TanStack Query is responsible for remote data: request status, caching, refetching, and invalidation. For example, saving a ticket invalidates its detail query, the ticket list, and the dashboard. A useful query key includes every input that changes the response, such as page, filters, and record ID. Leaving one out can show data for the wrong filter.

[api.ts](../../frontend/src/services/api.ts) is the single HTTP boundary. It sends same-origin credentials, initializes and attaches CSRF headers, parses Problem Details, and preserves status codes in `ApiError`. It deliberately does not store authentication tokens in local storage. The only local-storage value is the color-theme preference.

[TicketForm](../../frontend/src/features/tickets/TicketForm.tsx) combines React Hook Form and Zod. The schema checks useful client-side constraints, while the backend remains authoritative. Java handles transitions and authorization because browser code can be bypassed. API errors remain visible inside the dialog and do not discard user input.

[DataTable](../../frontend/src/components/DataTable.tsx) is generic over row types and receives typed column renderers. [ResourceForm](../../frontend/src/features/resources/ResourceForm.tsx) shares straightforward administrative forms using explicit field definitions. Complex ticket behavior has its own component rather than being forced into that abstraction. SCSS modules isolate shell styling; MUI handles common component behavior and focus management.

Be ready to explain why Redux is absent: the application has server state, route state, and small component state. Adding a second global store would duplicate responsibilities. Also explain the current trade-off: generic resource read projections are less strongly typed than ticket DTOs, so future API standardization should introduce explicit domain response records.

## Reviewed implementation checkpoint

Review regression: expired sessions now clear cached private queries, global search resets URL pagination, and asset date inputs normalize JDBC timestamps to calendar dates. The form regression submits unchanged dates through the real mutation boundary. See [Asset edit regression](../../frontend/src/features/resources/ResourceForm.test.tsx) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
