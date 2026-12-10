# Explain ResolveOps in an interview

ResolveOps is a single-organization IT service management platform. Employees request help, technicians work through a controlled ticket lifecycle, and managers inspect service commitments and operational trends. Assets, incident records, and knowledge articles preserve context around those requests.

A concise explanation: “The browser uses React and TypeScript with TanStack Query for server state. Nginx serves the SPA and proxies same-origin requests to a Spring Boot modular monolith. Spring Security manages cookie sessions in Redis, and PostgreSQL stores the business records. Commands enforce role and ownership rules and commit business changes, audit history, and notifications together.”

Walk through a real example. An employee creates a ticket in [TicketForm.tsx](../../frontend/src/features/tickets/TicketForm.tsx). The API client attaches a CSRF token. [TicketController](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketController.java) validates a record DTO. [TicketService](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketService.java) derives the requester and department from the session, calculates deadlines, saves the ticket, and records history. The frontend invalidates affected queries and opens the saved ticket.

Then demonstrate a negative case: a demo visitor cannot create a ticket even when calling the API directly. An employee cannot read another employee’s ticket. An old version cannot overwrite a newer edit. These behaviors are more convincing than describing security as a list of dependencies.

Study in this order: React architecture → request flow and Spring → security → database → testing → deployment → trade-offs. Run the application while reading. Follow links to the source and explain what each method does without relying on memorized terminology.

## Evidence and authorship

The initial implementation and documentation are AI-assisted. The engineering report identifies tests that were actually run. Hands-on exercises are intentionally uncompleted until you perform and explain them. Say “I used AI assistance to build this project and personally implemented/tested these changes” only when you can name those changes and show your commits. Do not claim production ownership, independent authorship, or performance measurements that you have not established.

The [60-question guide](INTERVIEW_QUESTIONS_AND_ANSWERS.md) provides starting answers, not a script. Replace the wording with your own understanding and use the [exercise log](HANDS_ON_EXERCISES.md) to build evidence.

## Reviewed implementation checkpoint

Follow the timed walkthrough for the complete form → security → controller → transaction → cache path. The owner’s personal exercise log remains blank until independently completed. See [Timed walkthrough](PROJECT_WALKTHROUGH.md) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
