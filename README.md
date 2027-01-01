# Antre

An online shop for the home that you walk through like a flat: the home page is a floor plan, and every room opens
into its own shelf. Built as a full-stack project with a Next.js storefront, an ASP.NET Core API on .NET 10 and a
PostgreSQL database, all started with one Docker command.

"Antre" is Turkish for the small hall behind the front door.

![The home page: a floor plan with photos in the rooms, open doors and room names](docs/screenshots/home.webp)

## Features

- A floor plan as the way in: point at a room and its light comes on, press it and you are there
- 47 products in six rooms, with search, filters, sorting and sets
- Product pages with photos, stock status, and what else is in the same room
- Cart, promo codes (try `COMEIN10` on a first order) and free standard shipping from $50
- Checkout by card through iyzico with 3D Secure, or payment on delivery
- Sign-in with email, Google or Apple, with order history and a cart and wishlist saved to the account
- Layouts for phones and desktops

## Screenshots

| Shop | Product page |
| :---: | :---: |
| ![A room page with its light on in the small floor plan, filters and products](docs/screenshots/shop.webp) | ![Headphones with the room they belong to, price, quantity and buttons](docs/screenshots/product.webp) |
| **Cart** | **Sign-in** |
| ![Cart with two products and the order summary](docs/screenshots/cart.webp) | ![Sign-in page with Google and Apple buttons next to the floor plan at the front door](docs/screenshots/sign-in.webp) |

### On a phone

| Home | Shop | Product |
| :---: | :---: | :---: |
| <img src="docs/screenshots/phone-home.webp" width="260" alt="Home page on a phone"> | <img src="docs/screenshots/phone-shop.webp" width="260" alt="A room page on a phone"> | <img src="docs/screenshots/phone-product.webp" width="260" alt="Product page on a phone"> |

## Tech stack

| Layer | Used |
| --- | --- |
| Storefront | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| API | ASP.NET Core Minimal APIs on .NET 10, Entity Framework Core, ASP.NET Core Identity |
| Database | PostgreSQL 18 |
| Payment and sign-in | iyzico, Google, Apple |
| Running it | Docker Compose |

The browser only talks to Next.js. Next.js passes `/api/*` on to the .NET API, which owns prices, stock,
accounts and orders.

## Run it

Needs [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
docker compose up --build
```

Then open http://localhost:8080. The first start creates the tables and adds the 47 products. The data stays in
a Docker volume between starts. `docker compose down` stops the shop, and `docker compose down -v` also deletes
its data.

## Card payment

<details>
<summary>Set up card payment with iyzico test keys</summary>

Cards are paid through [iyzico](https://docs.iyzico.com). Without keys the shop still works and offers payment on
delivery only.

1. Open a free test account at https://sandbox-merchant.iyzipay.com/auth/register. The SMS code is always `123456`.
2. Copy the API key and the secret key from Settings > Merchant Settings > API Keys.
3. Copy `.env.example` to `.env`, paste both keys there and start the shop again with `docker compose up --build`.

Checkout then offers "Card" and says that it is in test mode. These cards work on iyzico's test page, with any
later expiry date and any security code. If a bank page asks for an SMS code, it is `283126`.

| Card number | Result |
| --- | --- |
| `5528 7900 0000 0008` | Paid |
| `4111 1111 1111 1129` | Declined, not enough money |
| `4124 1111 1111 1116` | Declined, wrong security code |

How it works:

- Customers type their card on iyzico's page, never in the shop. The bank confirms every payment (3D Secure).
- An order is saved first and holds its stock while the customer pays. If the payment fails, the order is cancelled,
  the stock goes back and the cart stays full.
- The API asks iyzico for the result itself, when the customer returns and every two minutes after that. A customer
  who closes the page too early still gets the order they paid for.
- If money arrives for an order that is already cancelled, the API gives it back. If iyzico refuses that, the API log
  has a line that starts with `crit`, and the payment has to be returned in the iyzico panel.

To use the keys without Docker, run these in `api/Antre.Api`. They are saved outside of the project:

```bash
dotnet user-secrets set Iyzico:ApiKey "<your API key>"
```

```bash
dotnet user-secrets set Iyzico:SecretKey "<your secret key>"
```

</details>

## Sign in with Google and Apple

<details>
<summary>Get the Google and Apple keys</summary>

Without keys, both buttons on `/sign-in` say that they are not set up yet, and signing in by email works as usual.

### Google (free, also works on this computer)

1. Open https://console.cloud.google.com/auth/clients, create a project if you have none, and fill in the short form
   about the app (name and contact address).
2. Create a client of the type "Web application". Under "Authorized redirect URIs", add the addresses you use:
   - `http://localhost:8080/api/account/external/google/callback` for Docker
   - `http://localhost:3000/api/account/external/google/callback` for `pnpm dev`
   - `https://<your domain>/api/account/external/google/callback` for the real shop
3. Put the client ID and the client secret into `.env` and start the shop again with `docker compose up --build`.

Google starts every new app in testing. The shop only asks for name and email, so others can sign in as well, but
Google may show them a warning. Publish the app under "Audience" before the real launch.

### Apple (needs the paid Apple Developer Program and an https address)

Apple does not send visitors back to `localhost`, so this one can only be tried on a real domain.

1. At https://developer.apple.com/account/resources, create an App ID with "Sign in with Apple" switched on.
2. Create a Services ID and connect it to that App ID. Enter your domain, and
   `https://<your domain>/api/account/external/apple/callback` as the return URL. The Services ID is `APPLE_CLIENT_ID`.
3. Create a key with "Sign in with Apple" switched on. Its ID is `APPLE_KEY_ID`, and the file can be downloaded once.
   This prints the file as the one line that `APPLE_PRIVATE_KEY` needs:

   ```bash
   awk 'NF {printf "%s\\n", $0}' AuthKey_XXXXXXXXXX.p8
   ```

4. Set `APPLE_TEAM_ID` (top right in the Apple account) and `SITE_URL=https://<your domain>`.

How it works:

- The API takes an email address only if Google or Apple has confirmed it.
- If that address already has an account with a password, the shop asks for the password once and connects the two.
  Otherwise someone could register a stranger's address and wait for them to sign in with Google.
- Apple may pass on a private address that forwards to the customer. To reach it, Apple has to know the sender first.
- The logos are the companies' own artwork. Their rules do not allow other colors, or one button smaller than the other.

To use the keys without Docker, save them outside of the project, in `api/Antre.Api`:

```bash
dotnet user-secrets set Google:ClientId "<your client ID>"
```

```bash
dotnet user-secrets set Google:ClientSecret "<your client secret>"
```

</details>

## Work on the storefront

Start the database and the API in the background, then the storefront with live reload:

```bash
docker compose up -d --build db api
```

```bash
pnpm install
```

```bash
pnpm dev
```

Then open http://localhost:3000. Without the API you see the seed products, but signing in and ordering do not work.

## Work on the API

Needs the .NET 10 SDK. Start only the database with Docker, stop the API container if it runs, and use the SDK for
the rest:

```bash
docker compose up -d db
```

```bash
dotnet watch --project api/Antre.Api
```

The API listens on http://localhost:5080 and describes itself at http://localhost:5080/openapi/v1.json.

If `dotnet --version` does not say 10 inside `api/`, the SDK in `~/.dotnet` is not first on your PATH:

```bash
echo 'export PATH="$HOME/.dotnet:$PATH"' >> ~/.zshrc
```

### After a change

| Changed | Run |
| --- | --- |
| Request or response types | `pnpm api:types`, with the API running. It rewrites `src/lib/api-types.ts` |
| Classes in `Data/` | In `api/`: `dotnet tool restore`, then `dotnet dotnet-ef migrations add <Name> --project Antre.Api -o Data/Migrations`. The API applies it on its next start |
| `Data/Seed/catalog.json` | Nothing for a database that already has products. The seed only fills an empty one |

### Tests

```bash
dotnet test api/Antre.Api.Tests
```

They run against a real PostgreSQL that Docker starts for them. Set `TEST_DATABASE` to a connection string to use
a server that already runs. Each run makes its own database there and removes it.

## Where things are

| Path | What it holds |
| --- | --- |
| `api/Antre.Api/Data` | Tables, migrations and the seed |
| `api/Antre.Api/Checkout` | Prices, promo codes, stock, orders and card payments |
| `api/Antre.Api/Account` | Sign-in, also with Google and Apple, saved cart and wishlist |
| `src/lib/catalog-server.ts` | Loads the products, keeps them for a minute, and decides after an order whether pages change |
| `src/lib/catalog-client.ts` | The full product list in the browser, loaded from `/catalog.json` when first needed |
| `src/app/api` | Passes requests from the browser on to the API |
| `src/app/checkout/return` | Where iyzico sends customers back to |
| `src/data/rooms.ts`, `src/components/plan` | The rooms, and the floor plan drawn from them |
| `src/app/sign-in`, `src/components/account` | The sign-in page and the account page |
| `src/lib/store.ts`, `src/lib/account.ts` | Cart and wishlist in the browser, and saving them to the account |
| `src/data` | Texts that are still part of the code: sets, notes, help pages |

If this folder syncs with iCloud, as Desktop and Documents often do, copies named like `file 2.js` can turn up in
build output. A folder outside of them, such as `~/dev`, avoids that.

The design rules are in [DESIGN.md](DESIGN.md).

## Before a real launch

- Set `POSTGRES_PASSWORD` in a `.env` file before the first start. The default is only for your own computer.
- For real card payments, set live iyzico keys, `IYZICO_BASE_URL=https://api.iyzipay.com` and `SITE_URL` with the
  shop's https address. Without a live base URL, only test cards work.
- Prices are in US dollars. Ask iyzico to enable USD for your live account, or change `Iyzico.Currency` and the prices.
- iyzico requires a national identity number for each buyer. The shop does not ask for one and sends `11111111111`,
  as iyzico's own WooCommerce plugin does. Ask iyzico whether that is fine for your business.
- In the iyzico panel, switch off bank transfer and shopping credit. The shop expects card payments that finish at once.
- Refunds after a return are made in the iyzico panel.
- No e-mails are sent, so there is no order receipt, no password reset and no check that an address is real.
- There is no admin page. Order status, stock, prices and contact messages are changed or read in the database.
- The legal pages are placeholders.

## Credits

Photos come from [Unsplash](https://unsplash.com). Products and prices are sample content.
This is a demo project, not a real shop.
