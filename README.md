<a id="top"></a>

<div align="center">

  <a href="YOUR_LIVE_DEMO_URL">
    <img src="./public/assets/images/GathrLogo_bc1da227.png" alt="Gathr logo" width="104" />
  </a>

  <h1>Gathr</h1>

  <h3><em>Discover it. Ticket it. Scan in. Join the conversation.</em></h3>

  <p>
    A full-stack platform for live events — unifying <strong>discovery</strong>, <strong>ticketing</strong>, <strong>gifting</strong>,<br/>
    <strong>QR entry verification</strong>, and <strong>real-time attendee community</strong> in one place.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Status-Active-FF9500?style=for-the-badge&labelColor=141414" alt="Status" />
    <img src="https://img.shields.io/badge/Accent-%23ED4400-ED4400?style=for-the-badge&labelColor=141414" alt="Brand Accent" />
    <img src="https://img.shields.io/badge/React-141414?style=for-the-badge&logo=react&logoColor=FF9500" alt="React" />
    <img src="https://img.shields.io/badge/TypeScript-141414?style=for-the-badge&logo=typescript&logoColor=FF7A00" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Express-141414?style=for-the-badge&logo=express&logoColor=FF6200" alt="Express" />
    <img src="https://img.shields.io/badge/MongoDB-141414?style=for-the-badge&logo=mongodb&logoColor=FF4D00" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Socket.IO-141414?style=for-the-badge&logo=socketdotio&logoColor=E64600" alt="Socket.IO" />
  </p>

  <p>
    <a href="YOUR_LIVE_DEMO_URL"><b>🚀 Live Demo</b></a> &nbsp;•&nbsp;
    <a href="#-features"><b>✨ Features</b></a> &nbsp;•&nbsp;
    <a href="#-getting-started"><b>⚡ Quick Start</b></a> &nbsp;•&nbsp;
    <a href="#-api-reference"><b>📡 API Reference</b></a> &nbsp;•&nbsp;
    <a href="https://github.com/YOUR_USERNAME/YOUR_REPO/issues"><b>🐛 Report a Bug</b></a>
  </p>

  <img src="https://capsule-render.vercel.app/api?type=rect&color=gradient&customColorList=11,12,13&height=3" width="100%" alt="Amber to orange gradient divider" />

  <br/>

  <img src="./public/assets/screenshots/discover.JPG" alt="Gathr Discover hero preview" width="92%" />

</div>

---

## 🎯 Overview

Running an event often means juggling one tool for listings, another for payments, a spreadsheet at the door, and a group chat somewhere else. **Gathr brings the entire event lifecycle into a single full-stack experience.**

<table>
  <thead>
    <tr>
      <th width="50%">🎟️ For Attendees</th>
      <th width="50%">🎪 For Organizers</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td valign="top">
        Discover events by location, category, or distance, buy or gift passes, store QR tickets in one wallet, and join real-time crowd chat once checked in.
      </td>
      <td valign="top">
        Publish rich event pages, sell or give away tickets, customize passes, scan guests at the door, manage orders, and collaborate with team admins.
      </td>
    </tr>
  </tbody>
</table>

---

## ✨ Features

<table>
  <tr>
    <td width="33.33%" valign="top">
      <h4>🧭 Smart Discovery</h4>
      Filter events by country, city, category, trending, sponsored, or keyword. <b>Near Me</b> combines browser geolocation with Haversine distance.
    </td>
    <td width="33.33%" valign="top">
      <h4>🎪 Rich Event Pages</h4>
      Image and video carousels, venue details, multi-session schedules, host branding, and optional ticket availability visibility.
    </td>
    <td width="33.33%" valign="top">
      <h4>💳 Stripe Checkout</h4>
      Checkout flows with coupon calculations and signed webhooks. Free and 100%-discounted orders issue passes immediately.
    </td>
  </tr>
  <tr>
    <td width="33.33%" valign="top">
      <h4>🎁 Ticket Gifting</h4>
      Send tickets via email with a personal note. Gifted passes are automatically claimed when the recipient signs up with that address.
    </td>
    <td width="33.33%" valign="top">
      <h4>📲 QR Door Entry</h4>
      Live camera scanning or manual code check-in. Scanned tickets transition to <code>entered</code> and block duplicate reuse.
    </td>
    <td width="33.33%" valign="top">
      <h4>💬 Live Event Chat</h4>
      Real-time room chat with presence and typing indicators, unlocked for checked-in attendees and event admins.
    </td>
  </tr>
  <tr>
    <td width="33.33%" valign="top">
      <h4>🎨 Pass Customizer</h4>
      Live visual preview for backgrounds, colors, QR styling, layouts, and tier labels.
    </td>
    <td width="33.33%" valign="top">
      <h4>📊 Organizer Console</h4>
      Track orders, buyers, gift attribution, check-in timestamps, payment states, and team permissions.
    </td>
    <td width="33.33%" valign="top">
      <h4>🌗 Dual Theme</h4>
      Clean light surfaces and deep obsidian dark mode anchored by Gathr's signature <code>#ED4400</code> accent.
    </td>
  </tr>
</table>

<details>
<summary><b>🔐 Built-In Security & Safeguards</b></summary>
<br/>

- **Password & Session Security:** Scrypt password hashing paired with JWT sessions stored in `HttpOnly` cookies
- **OAuth Protection:** Google OAuth flow protected with single-use, browser-bound CSRF state
- **Logout Hardening:** Strict `Origin` verification on session teardown
- **Payment Integrity:** Cryptographically verified Stripe webhook signatures
- **Realtime Access Control:** Authenticated Socket.IO handshakes and room-level authorization checks

</details>

---

## 📸 Preview

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./public/assets/screenshots/discover.JPG" alt="Gathr Discover page" width="100%" /><br/>
      <b>Discover</b><br/>
      <sub>Search, tabs, and location filtering</sub>
    </td>
    <td width="50%" align="center">
      <img src="./public/assets/screenshots/eventdetail.JPG" alt="Gathr Event detail page" width="100%" /><br/>
      <b>Event Detail</b><br/>
      <sub>Media gallery, sessions, coupons, and gifting</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/assets/screenshots/mytickets.JPG" alt="Gathr My Tickets page" width="100%" /><br/>
      <b>My Tickets</b><br/>
      <sub>Purchased and claimed gift QR passes</sub>
    </td>
    <td width="50%" align="center">
      <img src="./public/assets/screenshots/organizerconsole.JPG" alt="Gathr Organizer console" width="100%" /><br/>
      <b>Organizer Console</b><br/>
      <sub>QR scanner, order insights, and team admins</sub>
    </td>
  </tr>
</table>

---

## 🧰 Tech Stack

<table>
  <tr>
    <td width="22%"><b>Frontend</b></td>
    <td>
      <img src="https://img.shields.io/badge/React-141414?style=flat-square&logo=react&logoColor=FF9500" alt="React" />
      <img src="https://img.shields.io/badge/Vite-141414?style=flat-square&logo=vite&logoColor=FF8500" alt="Vite" />
      <img src="https://img.shields.io/badge/TypeScript-141414?style=flat-square&logo=typescript&logoColor=FF7500" alt="TypeScript" />
      <img src="https://img.shields.io/badge/Tailwind_CSS-141414?style=flat-square&logo=tailwindcss&logoColor=FF6500" alt="Tailwind CSS" />
      <img src="https://img.shields.io/badge/Zustand-141414?style=flat-square&logoColor=FF5500" alt="Zustand" />
      <img src="https://img.shields.io/badge/Axios-141414?style=flat-square&logo=axios&logoColor=ED4400" alt="Axios" />
    </td>
  </tr>
  <tr>
    <td><b>Backend & Realtime</b></td>
    <td>
      <img src="https://img.shields.io/badge/Node.js-141414?style=flat-square&logo=nodedotjs&logoColor=FF9500" alt="Node.js" />
      <img src="https://img.shields.io/badge/Express-141414?style=flat-square&logo=express&logoColor=FF6B00" alt="Express" />
      <img src="https://img.shields.io/badge/Socket.IO-141414?style=flat-square&logo=socketdotio&logoColor=ED4400" alt="Socket.IO" />
    </td>
  </tr>
  <tr>
    <td><b>Data & Media</b></td>
    <td>
      <img src="https://img.shields.io/badge/MongoDB_Atlas-141414?style=flat-square&logo=mongodb&logoColor=FF9500" alt="MongoDB Atlas" />
      <img src="https://img.shields.io/badge/Mongoose-141414?style=flat-square&logo=mongoose&logoColor=FF6B00" alt="Mongoose" />
      <img src="https://img.shields.io/badge/Cloudinary-141414?style=flat-square&logo=cloudinary&logoColor=ED4400" alt="Cloudinary" />
    </td>
  </tr>
  <tr>
    <td><b>Payments, Auth & Mail</b></td>
    <td>
      <img src="https://img.shields.io/badge/Stripe-141414?style=flat-square&logo=stripe&logoColor=FF9500" alt="Stripe" />
      <img src="https://img.shields.io/badge/Google_OAuth_2.0-141414?style=flat-square&logo=google&logoColor=FF7A00" alt="Google OAuth 2.0" />
      <img src="https://img.shields.io/badge/JWT-141414?style=flat-square&logo=jsonwebtokens&logoColor=FF5C00" alt="JWT" />
      <img src="https://img.shields.io/badge/Nodemailer-141414?style=flat-square&logoColor=ED4400" alt="Nodemailer" />
    </td>
  </tr>
  <tr>
    <td><b>QR Tooling</b></td>
    <td>
      <img src="https://img.shields.io/badge/qrcode-141414?style=flat-square&logoColor=FF9500" alt="qrcode" />
      <img src="https://img.shields.io/badge/html5--qrcode-141414?style=flat-square&logoColor=ED4400" alt="html5-qrcode" />
    </td>
  </tr>
</table>

---

## ⚡ Getting Started

### Prerequisites

- **[Node.js](https://nodejs.org/)** and `npm`
- **Optional external services:** MongoDB Atlas, Stripe, Cloudinary, Google Cloud OAuth, and an SMTP provider

### Quick Setup

```bash
# 1. Clone the repository
git clone [https://github.com/YOUR_USERNAME/YOUR_REPO.git](https://github.com/YOUR_USERNAME/YOUR_REPO.git)
cd YOUR_REPO

# 2. Install dependencies
npm install

# 3. Create your local environment configuration
cp .env.example .env

# 4. Launch Express, Socket.IO, and Vite
npm run dev
```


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

MIT License

---

<div align="center">

## 👤 Author

**Suhail Talpur**

<a href="https://github.com/SuhailTalpur"><img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" /></a>
<a href="https://www.linkedin.com/in/mir-suhail-talpur/"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge" alt="LinkedIn" /></a>
<a href="https://www.mirsuhail.site/"><img src="https://img.shields.io/badge/Portfolio-ED4400?style=for-the-badge" alt="Portfolio" /></a>

<br/><br/>

If Gathr is useful to you, consider giving it a ⭐

<a href="#top">Back to top ↑</a>

</div>