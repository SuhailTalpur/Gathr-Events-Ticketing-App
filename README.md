# Gathr — Live Events & Ticketing Platform

Gathr is a full-stack event discovery, ticketing, gifting, QR entry verification, and real-time attendee community platform built with React, Vite, Tailwind CSS, Express, MongoDB Atlas, Socket.IO, Cloudinary, Stripe, and JWT + Google OAuth 2.0.

---

## Architecture Diagram

```mermaid
flowchart TB
  subgraph Client["React + Vite + Tailwind CSS + Zustand"]
    UI["Pages: Discover / Event Detail / Checkout / My Tickets / My Events"]
    QR["QR Generator (qrcode) & Camera Scanner (html5-qrcode)"]
    ChatUI["Real-Time Group Chat UI"]
    Axios["Axios API Client (In-Memory Bearer JWT + Cookies)"]
    SockClient["Socket.IO Client"]
  end

  subgraph Server["Node.js + Express + Socket.IO (Port 3000)"]
    REST["REST API (/api/*)"]
    OAuth["Google OAuth Callback (/auth/callback)"]
    Webhook["Stripe Raw-Body Webhook (/api/stripe/webhook)"]
    SockSrv["Socket.IO Server (Room Auth + Presence)"]
    OrderSvc["Order Fulfillment & Gift Email Service"]
  end

  subgraph External["Cloud Services & Storage"]
    Mongo["MongoDB Atlas (Mongoose)"]
    Stripe["Stripe Checkout & Webhooks"]
    Cloud["Cloudinary (Images & Videos)"]
    Google["Google OAuth 2.0"]
    SMTP["SMTP Mailer (Nodemailer)"]
  end

  UI --> Axios --> REST
  UI --> QR
  ChatUI --> SockClient <--> SockSrv
  REST --> Mongo
  REST --> Stripe
  REST --> Cloud
  REST --> OrderSvc --> SMTP
  Stripe --> Webhook --> OrderSvc
  OAuth <--> Google
  SockSrv --> Mongo
```

> **Note for local preview**: When `MONGODB_URI` or `CLOUDINARY_*` environment variables are not set, the server persists data cleanly in an empty local JSON store (`./data/gathr-store.json`) and confines uploaded media to `./uploads` without any sample data.

---

## Core Features

- **Discovery Homepage**: Filter events by **Country**, **City**, **Category**, **Trending**, **Near Me** (browser Geolocation + Haversine distance), **Sponsored**, and keyword search.
- **Rich Event Detail Page**: Image & video carousel, venue details, multi-session schedules, host logo and company name, ticket availability (toggleable by host), **Coupon Code** validation, **Buy Ticket**, and **Gift Ticket via Email**.
- **Stripe Checkout Flow**: Dedicated React checkout page, coupon discount math, Stripe Checkout Sessions, signed webhook handler, and dedicated **Success** (`/checkout/success`) and **Cancel/Failure** (`/checkout/cancel`) pages. Free events and 100% coupons issue QR passes immediately.
- **My Tickets**: View purchased passes and tickets gifted by someone (displaying gifter name and message), plus real-time **Group Chat** unlocked once the ticket is scanned at the door.
- **My Events & Organizer Console**:
  - **Create / Edit Event**: Cover image, gallery images & videos, multiple dates/times, host branding, pricing or free entry, optional capacity limit with show/hide toggle, coupon codes, and live **Ticket Customizer** (background image, primary/accent/text colors, QR dot & background colors, layout styles, tier label).
  - **Entry Scanner**: Camera QR scanning via `html5-qrcode` + manual ticket code check-in. Immediately marks tickets as `entered` to block reuse and broadcasts live updates to all event admins via Socket.IO.
  - **Ticket Buyers & Orders**: Real-time table of issued passes, direct vs. gift attribution, check-in timestamps, and order payment status.
  - **Event Admins**: Add or remove team admins by email.
- **Dual Theme**: Crisp white Light Mode and deep obsidian Dark Mode with `#ED4400` primary accent and `Turquoise BC` wordmark typography.

---

## REST API Documentation

Base URL: `/api`

### Configuration
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/config` | Public | Returns boolean feature availability (`stripeEnabled`, `googleOAuthEnabled`, `cloudinaryEnabled`, `mongoEnabled`, `smtpEnabled`). |

### Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Create user account (`{ name, email, password }`). Scrypt-hashes password, claims any gifted tickets matching email, returns `{ token, user }`. |
| `POST` | `/auth/login` | Public | Authenticate with `{ email, password }`. Returns `{ token, user }`. |
| `GET` | `/auth/me` | Optional | Restores session from `Bearer` token or `gathr_session` HttpOnly cookie. |
| `POST` | `/auth/logout` | Cookie/Origin | Clears `gathr_session` cookie. Enforces strict `Origin` verification. |
| `GET` | `/auth/google/url` | Public | Generates single-use CSRF `state`, sets browser-bound `oauth_state_nonce` cookie, returns Google authorization URL. |
| `GET` | `/auth/callback` | Public | Handles Google OAuth callback (also registered at `/auth/callback/`), exchanges code, creates/updates user, posts `OAUTH_AUTH_SUCCESS` via `postMessage`. |

### Uploads
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/uploads` | Required | Multipart upload (`file`). Streams to Cloudinary when configured; falls back to confined `./uploads` directory. Supports JPG, PNG, WebP, GIF, MP4, WebM, MOV up to 40 MB. |

### Events
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/events` | Public | List/filter events. Query params: `q`, `country`, `city`, `category`, `tab` (`all`, `trending`, `nearme`, `sponsored`), `lat`, `lng`. Returns `{ events, facets }`. |
| `GET` | `/events/mine` | Required | List events created by or administered by the current user. |
| `GET` | `/events/:id` | Optional | Fetch full event detail (increments view count; includes private fields like `coupons` and `adminEmails` for admins). |
| `POST` | `/events` | Required | Create a new event. |
| `PUT` | `/events/:id` | Admin | Update an existing event. |
| `DELETE` | `/events/:id` | Creator | Delete an event. |
| `POST` | `/events/:id/admins` | Admin | Add admin email (`{ email }`). |
| `DELETE` | `/events/:id/admins` | Creator | Remove admin email (`{ email }`). |
| `GET` | `/events/:id/buyers` | Admin | Returns `{ orders, tickets, summary }` for the organizer dashboard. |
| `POST` | `/events/:id/validate-coupon` | Public | Validate coupon (`{ code, quantity }`). Returns discount math. |
| `POST` | `/events/:id/scan` | Admin | Verify & admit ticket (`{ code }`). Marks `status: 'entered'`, blocks reuse (`409`), and emits `ticket:scanned`. |

### Orders, Payments & Tickets
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders/checkout` | Required | Creates an order for purchase or email gift. Completes immediately for free/`$0` orders, or returns Stripe Checkout `checkoutUrl`. |
| `GET` | `/orders/verify` | Required | Verifies order status by `session_id` or `order_id` and returns issued tickets. |
| `POST` | `/orders/:id/cancel` | Required | Marks a pending order as `canceled`. |
| `POST` | `/stripe/webhook` | Stripe Sig | Raw-body webhook handling `checkout.session.completed`, `checkout.session.expired`, and `payment_intent.payment_failed`. |
| `GET` | `/tickets/mine` | Required | Returns `{ tickets, giftedSent }` enriched with event metadata and `canChat` permission. |
| `GET` | `/chat/:eventId/messages` | Entered/Admin | Fetch persisted chat message history for an event. |

---

## Database Schema Documentation (MongoDB Atlas)

Implemented in `server/db/mongoModels.ts`:

### `users`
- `_id: String` (prefixed `usr_`)
- `name: String` (required)
- `email: String` (unique, lowercase, indexed)
- `passwordHash?: String` (`salt:scryptHex`)
- `avatarUrl?: String`
- `googleId?: String` (sparse index)
- `provider: 'local' | 'google'`
- `createdAt: String` (ISO timestamp)

### `events`
- `_id: String` (prefixed `evt_`)
- `creatorId: String` (indexed)
- `adminEmails: String[]`, `adminIds: String[]` (indexed)
- `title`, `description`, `category` (indexed), `country` (indexed), `city` (indexed), `venueName`, `venueAddress`
- `latitude?: Number`, `longitude?: Number`
- `sessions: [{ id, date, startTime, endTime?, label? }]`
- `coverImageUrl: String`, `media: [{ id, url, type: 'image' | 'video', caption? }]`
- `hostCompanyName: String`, `hostLogoUrl?: String`
- `isFree: Boolean`, `price: Number`, `currency: String`
- `totalCapacity: Number | null`, `soldCount: Number`, `showAvailability: Boolean`
- `isSponsored: Boolean` (indexed), `isTrending: Boolean` (indexed), `viewsCount: Number`
- `coupons: [{ code, discountType, discountValue, maxUses?, usedCount, active, expiresAt? }]`
- `ticketStyle: { backgroundImageUrl?, primaryColor, accentColor, textColor, qrForeground, qrBackground, layoutStyle, showSeatOrTier, tierLabel, customFooterNote? }`
- `createdAt`, `updatedAt`

### `orders`
- `_id: String` (prefixed `ord_`)
- `eventId`, `buyerId` (indexed), `buyerName`, `buyerEmail`
- `quantity: Number`, `isGift: Boolean`, `recipientEmail?`, `recipientName?`, `giftMessage?`
- `sessionId?`, `couponCode?`, `unitPrice`, `discountAmount`, `totalAmount`, `currency`
- `status: 'pending' | 'paid' | 'failed' | 'canceled' | 'free'` (indexed)
- `stripeSessionId?` (sparse index), `stripePaymentIntentId?`, `emailSent: Boolean`
- `createdAt`, `updatedAt`

### `tickets`
- `_id: String` (prefixed `tkt_`)
- `code: String` (unique, indexed — format `GTH-XXXX-XXXXXXXX`)
- `orderId`, `eventId` (indexed), `ownerId` (indexed), `ownerEmail` (indexed), `ownerName`
- `buyerId`, `buyerName`, `buyerEmail`
- `isGift: Boolean`, `giftedByName?`, `giftedByEmail?`, `giftMessage?`
- `sessionLabel?`, `sessionDate?`, `sessionTime?`
- `status: 'valid' | 'entered' | 'cancelled'` (indexed)
- `enteredAt?`, `enteredByAdminId?`, `enteredByAdminName?`, `createdAt`

### `chatmessages`
- `_id: String` (prefixed `msg_`)
- `eventId: String` (compound index with `createdAt`)
- `senderId`, `senderName`, `senderAvatarUrl?`, `isAdmin: Boolean`, `text: String`, `createdAt: String`

---

## WebSocket Event Documentation (Socket.IO)

Authentication is required on the Socket.IO handshake via `auth.token` (JWT) or the `gathr_session` cookie.

### Client → Server Events
| Event | Payload | Access | Description |
| :--- | :--- | :--- | :--- |
| `chat:join` | `{ eventId: string }` | Entered attendee or Admin | Joins `event:<eventId>` room, triggers `chat:history` and `chat:presence`. |
| `chat:leave` | `{ eventId: string }` | Joined user | Leaves room and broadcasts updated presence. |
| `chat:message` | `{ eventId: string, text: string }` | Entered attendee or Admin | Persists message (max 2000 chars) and broadcasts to room. |
| `chat:typing` | `{ eventId: string, isTyping: boolean }` | Joined user | Broadcasts typing state to other room members. |
| `admin:watch` | `{ eventId: string }` | Event Admin | Subscribes to `admin:<eventId>` for live entry scan events. |

### Server → Client Events
| Event | Payload | Description |
| :--- | :--- | :--- |
| `chat:history` | `{ eventId, messages: ChatMessage[] }` | Latest 150 persisted messages sent on room join. |
| `chat:message` | `ChatMessage` | Newly persisted chat message broadcast to room. |
| `chat:presence` | `{ eventId, users: PresenceUser[] }` | Live list of connected attendees/admins in the room. |
| `chat:typing` | `{ eventId, userId, name, isTyping }` | Typing indicator delta. |
| `chat:attendee_entered` | `{ ownerName, enteredAt }` | Notifies the room when a new guest checks in. |
| `chat:error` | `{ eventId?, error: string }` | Authorization or validation error message. |
| `ticket:scanned` | `{ ticketId, code, ownerName, ownerEmail, enteredAt, enteredByAdminName }` | Sent to `admin:<eventId>` on successful door scan. |

---

## Environment Variables

See `.env.example` for the full template:

```env
APP_URL="MY_APP_URL"
MONGODB_URI=""
JWT_SECRET=""
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""
SMTP_HOST=""
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASS=""
SMTP_FROM="Gathr <tickets@gathr.app>"
```

### Google OAuth Callback URLs
Register both callback paths in your Google Cloud OAuth 2.0 Web Client:
- Development: `<APP_URL>/auth/callback`
- Shared/Production: `<SHARED_APP_URL>/auth/callback`

### Local Development
```bash
npm install
npm run dev      # Starts Express + Socket.IO + Vite on http://0.0.0.0:3000
npm run build    # Builds production frontend bundle to dist/
npm run lint     # Runs TypeScript type checks
```
