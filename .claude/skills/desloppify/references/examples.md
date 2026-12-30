# Before / after examples

Short examples for the rules in `SKILL.md`. They are in TypeScript and Python, but the
rules are language-agnostic: apply the idea, in the idiom of the repo being reviewed.

## A2 · flat, not nested

Before:
```ts
function shippingCost(order: Order): number {
  if (order.items.length > 0) {
    if (order.country === "IT") {
      if (order.total > 50) {
        return 0;
      } else {
        return 5;
      }
    } else {
      return 15;
    }
  } else {
    return 0;
  }
}
```

After:
```ts
const FREE_SHIPPING_THRESHOLD = 50;

function shippingCost(order: Order): number {
  if (order.items.length === 0) return 0;
  if (order.country !== "IT") return 15;
  return order.total > FREE_SHIPPING_THRESHOLD ? 0 : 5;
}
```

## A4 · defensive noise

Before (`user: User` is non-nullable and `getUser` already validated `email`):
```ts
function greeting(user: User): string {
  try {
    if (!user) return "";
    if (typeof user.name !== "string") return "";
    return `Hello, ${user.name}`;
  } catch (e) {
    console.error(e);
    return "";
  }
}
```

After:
```ts
function greeting(user: User): string {
  return `Hello, ${user.name}`;
}
```

## A5 · swallowed error

Before:
```py
def load_config(path):
    try:
        with open(path) as f:
            return json.load(f)
    except Exception as e:
        print(f"Error: {e}")
        return {}
```

After (the caller decides what a missing config means):
```py
def load_config(path: Path) -> dict:
    with open(path) as f:
        return json.load(f)
```

## A6 · speculative code

Before:
```ts
interface PriceFormatter { format(cents: number): string }

class EuroPriceFormatter implements PriceFormatter {
  constructor(private options: { locale?: string; showSymbol?: boolean } = {}) {}
  format(cents: number): string {
    return (cents / 100).toFixed(2) + " €";
  }
}
```

After (one implementation, options never read):
```ts
function formatEuros(cents: number): string {
  return (cents / 100).toFixed(2) + " €";
}
```

## B1, B2, B5 · comments that cost more than they give

Before:
```py
def active_emails(users):
    """
    Get active emails.

    Args:
        users: the users

    Returns:
        the emails
    """
    # Initialize the result list
    result = []
    # Loop over users
    for u in users:
        # Check if the user is active (added as requested)
        if u.active:
            # Append the email
            result.append(u.email)
    # Return the result
    return result
```

After:
```py
def active_emails(users: list[User]) -> list[str]:
    return [user.email for user in users if user.active]
```

## B7 · a comment that wants to be a name

Before:
```ts
// check if the token is still valid, with 30s of margin for clock skew
if (token.expiresAt - 30_000 > Date.now()) { ... }
```

After:
```ts
const CLOCK_SKEW_MS = 30_000;

function isStillValid(token: Token, now: number): boolean {
  return token.expiresAt - CLOCK_SKEW_MS > now;
}

if (isStillValid(token, Date.now())) { ... }
```

## Comments worth keeping

```ts
// The payment provider rounds half-down, not half-up: match it or totals drift by 1 cent.
// See https://github.com/acme/shop/issues/412
const amount = roundHalfDown(total * rate);
```

```py
# Must run before clear_cache(): it reads the entries clear_cache() deletes.
snapshot = build_snapshot(cache)
```

## C1, C2, C3 · one job each, logic away from I/O

Before:
```ts
async function sendReminders() {
  const res = await fetch(process.env.API_URL + "/invoices");
  const invoices = await res.json();
  const now = new Date();
  for (const inv of invoices) {
    const days = (now.getTime() - new Date(inv.dueDate).getTime()) / 86_400_000;
    if (!inv.paid && days > 7 && days < 30) {
      await fetch(process.env.API_URL + "/email", {
        method: "POST",
        body: JSON.stringify({ to: inv.customerEmail, subject: `Invoice ${inv.id} is overdue` }),
      });
    }
  }
}
```

After: the decision is a pure function you can test with a date and a list; the I/O is a thin
shell that gets its dependencies passed in.
```ts
const DAY_MS = 86_400_000;

export function daysOverdue(invoice: Invoice, now: Date): number {
  return (now.getTime() - new Date(invoice.dueDate).getTime()) / DAY_MS;
}

export function needsReminder(invoice: Invoice, now: Date): boolean {
  const days = daysOverdue(invoice, now);
  return !invoice.paid && days > 7 && days < 30;
}

export async function sendReminders(api: InvoiceApi, now: Date): Promise<void> {
  const invoices = await api.listInvoices();
  for (const invoice of invoices.filter((inv) => needsReminder(inv, now))) {
    await api.sendEmail(invoice.customerEmail, `Invoice ${invoice.id} is overdue`);
  }
}
```

Tests to suggest: paid invoice → no reminder; 7 days → no; 8 days → yes; 30 days → no.

## C5 · boolean flag parameter

Before: `exportReport(data, true)`

After: `exportReportAsCsv(data)` and `exportReportAsPdf(data)`.

## C7 · over-fragmented

Before:
```ts
function getUserName(user: User) { return user.name; }
function isNameEmpty(name: string) { return name.length === 0; }

const name = getUserName(user);
if (isNameEmpty(name)) { ... }
```

After:
```ts
if (user.name.length === 0) { ... }
```
