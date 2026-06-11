# CEUS Marketing Request Bot

A Discord bot for marketing request intake. Each request opens a dedicated
thread and pings the team roles configured for that request type.

## How it works

1. Someone runs `/request create type:🎨 Graphic Design priority:High`.
2. A modal collects the title, brief, deadline, and reference links.
3. The bot posts an embed in the request channel, opens a thread named
   `DES-7 | New conference banner`, and pings the roles mapped to
   *Graphic Design* inside the thread (pinging a role in a thread also adds
   its members to the thread).
4. Work happens in the thread. When it's done, `/request close` archives it.

## Commands

| Command | What it does |
| --- | --- |
| `/request create <type> [priority]` | Opens the request form, then creates the thread + pings |
| `/request close [id]` | Closes a request (run inside its thread, or pass an ID like `SOC-3`) |
| `/request list` | Lists all open requests |
| `/config add-role <type> <role>` | Ping this role for a request type (`Default` = every type) |
| `/config remove-role <type> <role>` | Stop pinging this role for a type |
| `/config channel [channel]` | Route all requests to one channel (omit to clear) |
| `/config view` | Show current role mappings + request channel |
| `/help` | Command overview |

`/config` requires the **Manage Server** permission. Requests can be closed by
their requester or anyone with **Manage Threads**.

Request types: Social Media, Graphic Design, Video / Motion, Email Campaign,
Press / PR, Event Promotion, Website / Landing Page, Other. Add or edit types
in `src/lib/requestTypes.js` — commands pick them up on the next
`npm run deploy`.

## Setup

### 1. Create the Discord application

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications) → **New Application**.
2. **Bot** tab → **Reset Token** → copy the token.
3. **General Information** tab → copy the **Application ID**.

No privileged gateway intents are needed.

### 2. Invite the bot to your server

Replace `YOUR_APP_ID` and open:

```
https://discord.com/oauth2/authorize?client_id=YOUR_APP_ID&scope=bot%20applications.commands&permissions=326417730560
```

That permission set is: View Channels, Send Messages, Send Messages in
Threads, Create Public Threads, Manage Threads, Embed Links, Read Message
History, and **Mention @everyone, @here and All Roles** (required so the bot
can ping team roles that aren't user-mentionable).

### 3. Configure and run

```bash
cp .env.example .env   # paste DISCORD_TOKEN, DISCORD_CLIENT_ID, optional DISCORD_GUILD_ID
npm install
npm run deploy          # registers the slash commands
npm start               # or: npm run dev (auto-restarts on file changes)
```

### 4. Configure role pings (in Discord, as a server admin)

```
/config add-role type:🎨 Graphic Design role:@design-team
/config add-role type:📣 Default (all types) role:@marketing-leads
/config channel channel:#marketing-requests   (optional)
```

Then anyone can file requests with `/request create`.

## Development

```bash
npm test   # unit tests (node:test) for storage, ID generation, formatting
```

State (role mappings, counters, requests) lives in a JSON file at
`data/store.json` — no database needed. Set `DATA_FILE` to relocate it.

```
src/
  index.js            client + interaction routing
  deploy-commands.js  registers slash commands with Discord
  config.js           env loading
  storage.js          JSON persistence (guild-scoped)
  store.js            shared Store instance
  commands/           request.js, config.js, help.js
  lib/                requestTypes.js, format.js, embeds.js
```
