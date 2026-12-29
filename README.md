<a id="top"></a>

<div align="center">

<h1>🎟️ Gathr</h1>

<h3>Discover it. Ticket it. Scan in. Join the conversation.</h3>

<p>
  A full-stack platform for live events: discovery, ticketing, gifting,<br/>
  QR entry verification, and real-time attendee community.
</p>

<p>
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MongoDB_Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB Atlas" />
  <img src="https://img.shields.io/badge/Stripe-635BFF?style=for-the-badge&logo=stripe&logoColor=white" alt="Stripe" />
  <img src="https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white" alt="Socket.IO" />
</p>

<p>
  <a href="YOUR_LIVE_DEMO_URL"><b>Live Demo</b></a> &nbsp;•&nbsp;
  <a href="#-getting-started"><b>Quick Start</b></a> &nbsp;•&nbsp;
  <a href="#-api-reference"><b>API Reference</b></a> &nbsp;•&nbsp;
  <a href="https://github.com/YOUR_USERNAME/YOUR_REPO/issues"><b>Report a Bug</b></a>
</p>

<img src="https://placehold.co/1200x600/ED4400/FFFFFF?text=Gathr+Hero+Screenshot" alt="Gathr hero screenshot placeholder" width="90%" />

</div>

---

## 🎯 Overview

Running an event often means juggling one tool for listings, another for payments, a spreadsheet at the door, and a group chat somewhere else. **Gathr brings the whole journey into one app.**

<table>
  <tr>
    <th width="50%">For attendees</th>
    <th width="50%">For organizers</th>
  </tr>
  <tr>
    <td valign="top">Find events by place, category, or distance. Buy or gift tickets, keep QR passes in one place, and chat with the crowd after check-in.</td>
    <td valign="top">Publish rich event pages, sell or give away tickets, design the pass, scan guests in, and manage orders with a team.</td>
  </tr>
</table>

---

## ✨ Features

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>🧭 Discovery</h3>
      Filter by country, city, category, trending, sponsored, or keyword. <b>Near Me</b> uses browser geolocation and Haversine distance.
    </td>
    <td width="33%" valign="top">
      <h3>🎪 Event Pages</h3>
      Image and video carousel, venue details, multi-session schedules, host branding, and optional availability display.
    </td>
    <td width="33%" valign="top">
      <h3>💳 Checkout</h3>
      Stripe Checkout with coupon math and signed webhooks. Free and fully discounted orders issue passes instantly.
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <h3>🎁 Gifting</h3>
      Send tickets by email with a personal message. Gifted passes are claimed when the recipient registers with that email.
    </td>
    <td width="33%" valign="top">
      <h3>📲 QR Entry</h3>
      Camera scanning or manual code check-in. A used ticket is marked <code>entered</code> and cannot be reused.
    </td>
    <td width="33%" valign="top">
      <h3>💬 Live Community</h3>
      Group chat with presence and typing indicators, unlocked for attendees once they are scanned in.
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <h3>🎨 Ticket Customizer</h3>
      Live preview of backgrounds, colors, QR styling, layouts, and tier labels.
    </td>
    <td width="33%" valign="top">
      <h3>📊 Organizer Console</h3>
      Orders, buyers, gift attribution, check-in times, payment status, and team admins.
    </td>
    <td width="33%" valign="top">
      <h3>🌗 Dual Theme</h3>
      Crisp light mode and deep obsidian dark mode with a signature <code>#ED4400</code> accent.
    </td>
  </tr>
</table>

### 🔐 Built-in safeguards

- Scrypt password hashing and JWT sessions with an `HttpOnly` cookie
- Google OAuth with single-use, browser-bound CSRF state
- Strict `Origin` verification on logout
- Signature-verified Stripe webhooks
- Authenticated Socket.IO handshake and room-level access checks

---

## 📸 Preview

<!-- Replace each placeholder URL with your own image, e.g. docs/screenshots/discover.png -->

<table>
  <tr>
    <td width="50%" align="center">
      <img src="https://placehold.co/800x500/ED4400/FFFFFF?text=Discover" alt="Discover page placeholder" /><br/>
      <b>Discover</b><br/><sub>Search and filter live events</sub>
    </td>
    <td width="50%" align="center">
      <img src="https://placehold.co/800x500/1F2937/FFFFFF?text=Event+Detail" alt="Event detail page placeholder" /><br/>
      <b>Event Detail</b><br/><sub>Media, sessions, coupons, and gifting</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="https://placehold.co/800x500/1F2937/FFFFFF?text=My+Tickets" alt="My Tickets page placeholder" /><br/>
      <b>My Tickets</b><br/><sub>Purchased and gifted QR passes</sub>
    </td>
    <td width="50%" align="center">
      <img src="https://placehold.co/800x500/ED4400/FFFFFF?text=Organizer+Console" alt="Organizer console placeholder" /><br/>
      <b>Organizer Console</b><br/><sub>Scanner, orders, and team admins</sub>
    </td>
  </tr>
</table>

<div align="center">

### 🎬 Demo

<a href="YOUR_DEMO_VIDEO_URL">
  <img src="https://placehold.co/1200x500/111827/FFFFFF?text=Watch+the+Demo" alt="Demo video placeholder" width="90%" />
</a>

</div>

---

## 🧰 Tech Stack

<table>
  <tr>
    <td><b>Frontend</b></td>
    <td>
      <img src="https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB" alt="React" />
      <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white" alt="Vite" />
      <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
      <img src="https://img.shields.io/badge/Tailwind_CSS-0F172A?logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS" />
      <img src="https://img.shields.io/badge/Zustand-443E38" alt="Zustand" />
      <img src="https://img.shields.io/badge/Axios-5A29E4?logo=axios&logoColor=white" alt="Axios" />
    </td>
  </tr>
  <tr>
    <td><b>Backend</b></td>
    <td>
      <img src="https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white" alt="Node.js" />
      <img src="https://img.shields.io/badge/Express-000000?logo=express&logoColor=white" alt="Express" />
      <img src="https://img.shields.io/badge/Socket.IO-010101?logo=socketdotio&logoColor=white" alt="Socket.IO" />
    </td>
  </tr>
  <tr>
    <td><b>Data & Media</b></td>
    <td>
      <img src="https://img.shields.io/badge/MongoDB_Atlas-47A248?logo=mongodb&logoColor=white" alt="MongoDB Atlas" />
      <img src="https://img.shields.io/badge/Mongoose-880000?logo=mongoose&logoColor=white" alt="Mongoose" />
      <img src="https://img.shields.io/badge/Cloudinary-3448C5?logo=cloudinary&logoColor=white" alt="Cloudinary" />
    </td>
  </tr>
  <tr>
    <td><b>Services & Auth</b></td>
    <td>
      <img src="https://img.shields.io/badge/Stripe-635BFF?logo=stripe&logoColor=white" alt="Stripe" />
      <img src="https://img.shields.io/badge/Google_OAuth_2.0-4285F4?logo=google&logoColor=white" alt="Google OAuth 2.0" />
      <img src="https://img.shields.io/badge/JWT-000000?logo=jsonwebtokens&logoColor=white" alt="JWT" />
      <img src="https://img.shields.io/badge/Nodemailer-22B573" alt="Nodemailer" />
    </td>
  </tr>
  <tr>
    <td><b>QR</b></td>
    <td>
      <img src="https://img.shields.io/badge/qrcode-generator-ED4400" alt="qrcode" />
      <img src="https://img.shields.io/badge/html5--qrcode-scanner-ED4400" alt="html5-qrcode" />
    </td>
  </tr>
</table>

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) and npm
- Optional: MongoDB Atlas, Stripe, Cloudinary, Google Cloud, and SMTP accounts

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env

# 4. Start Express, Socket.IO, and Vite
npm run dev
```

Open **http://localhost:3000**.

> [!TIP]
> **You can preview without cloud storage.** With no `MONGODB_URI`, data is saved to `./data/gathr-store.json`. With no Cloudinary keys, uploads go to `./uploads`. The local store starts empty, with no sample data.

### Scripts

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Starts the development server on port `3000` |
| `npm run build` | Builds the production frontend into `dist/` |
| `npm run lint` | Runs TypeScript type checks |

---

## 🔑 Environment Variables

```env
APP_URL="http://localhost:3000"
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

| Variable | Purpose |
| :--- | :--- |
| `APP_URL` | Public base URL of the app |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Signs session tokens. Use a long random value |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in |
| `STRIPE_SECRET_KEY` | Stripe Checkout |
| `STRIPE_WEBHOOK_SECRET` | Verifies Stripe webhook signatures |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image and video hosting |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Outgoing email |

> [!IMPORTANT]
> Never commit your `.env` file or real credentials.

<details>
<summary><b>Google OAuth setup</b></summary>
<br/>

Register the callback path in your Google Cloud OAuth 2.0 Web Client for each environment:

- Development: `<APP_URL>/auth/callback`
- Shared or production: `<SHARED_APP_URL>/auth/callback`

</details>

<details>
<summary><b>Testing Stripe webhooks locally</b></summary>
<br/>

With the [Stripe CLI](https://docs.stripe.com/stripe-cli) installed:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the signing secret it prints into `STRIPE_WEBHOOK_SECRET`, then restart the server.

</details>

---

## 📁 Project Structure

Key paths:

```text
.
├── server/
│   └── db/
│       └── mongoModels.ts     # Mongoose schemas
├── data/
│   └── gathr-store.json       # Local fallback data (when MongoDB is not set)
├── uploads/                   # Local fallback media (when Cloudinary is not set)
├── dist/                      # Production frontend build
├── .env.example               # Environment template
└── README.md
```

<!-- TODO: Expand this tree with your real frontend and server folders. -->

---

## 🔄 How It Works

```mermaid
sequenceDiagram
  autonumber
  actor A as Attendee
  participant G as Gathr
  participant S as Stripe
  actor O as Organizer

  O->>G: Publish event
  A->>G: Discover event and check out
  alt Paid order
    G-->>A: Stripe Checkout URL
    A->>S: Pay
    S->>G: Signed webhook
  else Free or 100% coupon
    G->>G: Complete order immediately
  end
  G-->>A: Issue QR pass
  O->>G: Scan pass at the door
  G->>G: Mark ticket as entered
  G-->>O: Live scan update to admins
  G-->>A: Group chat unlocked
```

<details>
<summary><b>System architecture</b></summary>
<br/>

```mermaid
flowchart TB
  subgraph Client["React + Vite Client"]
    UI["Pages"]
    QR["QR Generator and Scanner"]
    ChatUI["Group Chat UI"]
    Axios["Axios API Client"]
    SockClient["Socket.IO Client"]
  end

  subgraph Server["Node.js + Express (Port 3000)"]
    REST["REST API"]
    OAuth["OAuth Callback"]
    Webhook["Stripe Webhook"]
    SockSrv["Socket.IO Server"]
    OrderSvc["Order Fulfillment and Gift Email"]
  end

  subgraph External["Cloud Services"]
    Mongo[("MongoDB Atlas")]
    Stripe["Stripe"]
    Cloud["Cloudinary"]
    Google["Google OAuth"]
    SMTP["SMTP Mailer"]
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

</details>

---

## 📡 API Reference

Endpoints are under `/api`, except the OAuth callback at `/auth/callback`. Expand a section to explore.

<details>
<summary><b>Configuration, Authentication & Uploads</b></summary>
<br/>

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/config` | Public | Feature availability flags: `stripeEnabled`, `googleOAuthEnabled`, `cloudinaryEnabled`, `mongoEnabled`, `smtpEnabled` |
| `POST` | `/api/auth/register` | Public | Create an account with `{ name, email, password }`; claims matching gifted tickets |
| `POST` | `/api/auth/login` | Public | Sign in with `{ email, password }` |
| `GET` | `/api/auth/me` | Optional | Restore session from Bearer token or `gathr_session` cookie |
| `POST` | `/api/auth/logout` | Cookie / Origin | Clear the session cookie |
| `GET` | `/api/auth/google/url` | Public | Get the Google authorization URL |
| `GET` | `/auth/callback` | Public | Google OAuth callback |
| `POST` | `/api/uploads` | Required | Multipart `file` upload: JPG, PNG, WebP, GIF, MP4, WebM, MOV, up to 40 MB |

</details>

<details>
<summary><b>Events</b></summary>
<br/>

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | List and filter: `q`, `country`, `city`, `category`, `tab` (`all`, `trending`, `nearme`, `sponsored`), `lat`, `lng` |
| `GET` | `/api/events/mine` | Required | Events you created or administer |
| `GET` | `/api/events/:id` | Optional | Event detail; admins also see private fields |
| `POST` | `/api/events` | Required | Create an event |
| `PUT` | `/api/events/:id` | Admin | Update an event |
| `DELETE` | `/api/events/:id` | Creator | Delete an event |
| `POST` | `/api/events/:id/admins` | Admin | Add an admin by `{ email }` |
| `DELETE` | `/api/events/:id/admins` | Creator | Remove an admin by `{ email }` |
| `GET` | `/api/events/:id/buyers` | Admin | Orders, tickets, and summary |
| `POST` | `/api/events/:id/validate-coupon` | Public | Validate `{ code, quantity }` |
| `POST` | `/api/events/:id/scan` | Admin | Admit a ticket by `{ code }`; returns `409` on reuse |

</details>

<details>
<summary><b>Orders, Payments, Tickets & Chat</b></summary>
<br/>

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders/checkout` | Required | Create a purchase or gift order |
| `GET` | `/api/orders/verify` | Required | Verify by `session_id` or `order_id` |
| `POST` | `/api/orders/:id/cancel` | Required | Cancel a pending order |
| `POST` | `/api/stripe/webhook` | Stripe signature | Handles `checkout.session.completed`, `checkout.session.expired`, `payment_intent.payment_failed` |
| `GET` | `/api/tickets/mine` | Required | Your tickets and sent gifts |
| `GET` | `/api/chat/:eventId/messages` | Entered / Admin | Chat history |

</details>

<details>
<summary><b>WebSocket events (Socket.IO)</b></summary>
<br/>

Authenticate the handshake with `auth.token` (JWT) or the `gathr_session` cookie.

**Client → Server**

| Event | Payload | Access |
| :--- | :--- | :--- |
| `chat:join` | `{ eventId }` | Entered attendee or admin |
| `chat:leave` | `{ eventId }` | Joined user |
| `chat:message` | `{ eventId, text }` (max 2000 characters) | Entered attendee or admin |
| `chat:typing` | `{ eventId, isTyping }` | Joined user |
| `admin:watch` | `{ eventId }` | Event admin |

**Server → Client**

| Event | Payload |
| :--- | :--- |
| `chat:history` | `{ eventId, messages }` (latest 150) |
| `chat:message` | `ChatMessage` |
| `chat:presence` | `{ eventId, users }` |
| `chat:typing` | `{ eventId, userId, name, isTyping }` |
| `chat:attendee_entered` | `{ ownerName, enteredAt }` |
| `chat:error` | `{ eventId?, error }` |
| `ticket:scanned` | `{ ticketId, code, ownerName, ownerEmail, enteredAt, enteredByAdminName }` |

</details>

<details>
<summary><b>Database collections</b></summary>
<br/>

Defined in `server/db/mongoModels.ts`.

| Collection | ID prefix | Holds |
| :--- | :--- | :--- |
| `users` | `usr_` | Profile, unique email, password hash or Google ID, provider |
| `events` | `evt_` | Details, location, sessions, media, pricing, capacity, coupons, ticket style, admins |
| `orders` | `ord_` | Buyer, gift details, amounts, Stripe IDs, status (`pending`, `paid`, `failed`, `canceled`, `free`) |
| `tickets` | `tkt_` | Unique code (`GTH-XXXX-XXXXXXXX`), owner, session, status (`valid`, `entered`, `cancelled`), check-in record |
| `chatmessages` | `msg_` | Event, sender, admin flag, text, timestamp |

</details>

---

## 🤝 Contributing

Contributions are welcome.

1. Fork the repository
2. Create a branch: `git checkout -b feature/your-feature`
3. Run checks: `npm run lint && npm run build`
4. Commit your changes: `git commit -m "Add your feature"`
5. Push the branch and open a Pull Request

## 📄 License

`ADD_YOUR_LICENSE_HERE`

---

<div align="center">

## 👤 Author

**YOUR NAME**

<a href="https://github.com/YOUR_USERNAME"><img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" /></a>
<a href="https://www.linkedin.com/in/YOUR_LINKEDIN"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge" alt="LinkedIn" /></a>
<a href="YOUR_PORTFOLIO_URL"><img src="https://img.shields.io/badge/Portfolio-ED4400?style=for-the-badge" alt="Portfolio" /></a>

<br/><br/>

If Gathr is useful to you, consider giving it a ⭐

<a href="#top">Back to top ↑</a>

</div>