# KindQuest

> A gamified utility that connects lonely university students through blind matching, 8-bit avatars, and real-world sidequests.

## The Problem

University students — especially international and isolated ones — face an epidemic of loneliness. Existing social apps fail because they:

- Rely on **visual bias** (swiping on faces)
- Create **chat purgatory** with no path to real connection
- Induce **social anxiety** instead of reducing it

## The Solution

KindQuest is a **"Gamified Utility"** — not a game, but a functional connection tool wrapped in a comforting 8-bit skin. Users connect based on **how they think and feel**, not how they look.

### Key Principles

| Principle | What It Means |
|---|---|
| **Blind Matching** | No photos. Users are matched on psychographic compatibility ("Neuro-Context") |
| **Digital Mask** | Customizable 8-bit avatars provide psychological safety for shy/anxious users |
| **Anti-Dopamine** | No infinite scroll. The app's goal is to get users *off* the app and into the real world |
| **Kindness-First** | Every interaction is scaffolded to reduce anxiety and maximize warmth |

## Core User Journey

```
[Onboarding]          Answer psychographic "Vibe Check" questions
      |                     -> Generates your Starter Avatar
      v
[Blind Match]         Matched on mindset compatibility
      |                     -> See avatar + vibe resonance, NOT a face
      v
[Gamified Chat]       Pixel-art chat lobby with collaborative mini-games
      |                     -> Icebreakers replace awkward small talk
      v
[Sidequest]           Real-world meetup quest unlocked
      |                     -> "Meet at [Campus Cafe] to refill Social Energy"
      v
[Reward Loop]         Scan QR codes at meetup -> Earn XP & avatar loot
```

## Design System: "Kind Vibe"

- **Aesthetic:** Nostalgic 8-bit / Stardew Valley pixel art
- **Palette:** Calming earth tones — Sage Green, Soft Brown, Slate Blue
- **No "Notification Red"** or aggressive colors (cortisol-lowering design)
- **Anti-addiction UI** — encourages leaving the app, not staying on it

## Avatar & Identity System

Users build a **Meta-Character** instead of a profile:

- **No face uploads** — 8-bit avatar only
- **Wearable items signal personality**, not status:
  - Headphones → Audiophile / Introspective
  - Glowing Book → Deep Thinker
  - Shield → Guardian / Good Listener
- Items are earned through real-world meetups, not purchases

## Launch Strategy: "The Monash Blitz"

- **Target:** International & isolated students at Monash University (Clayton Campus)
- **Geo-fenced** to Clayton to guarantee match density
- **Guerrilla marketing:** Mystery 8-bit stickers with QR codes — *"Player 2 Found. Scan to Connect."*
- **Success metric:** Real-world meetups completed > app engagement time

## Project Structure

```
KindQuest/
├── README.md              # This file — project overview & build guide
├── idea.md                # Full idea & design strategy document
├── docs/                  # Detailed design docs (created during build)
│   ├── onboarding.md      # Onboarding flow spec
│   ├── matching.md        # Matching algorithm design
│   ├── chat.md            # Chat & mini-game mechanics
│   ├── quests.md          # Sidequest system design
│   └── avatar.md          # Avatar & item taxonomy
├── app/                   # Application source code
├── prisma/                # Database schema
└── public/                # Static assets & pixel art
```

## Tech Stack

> To be decided during the build phase. This repo is currently in the **design & strategy** stage.

## Status

- [x] Idea & design strategy (`idea.md`)
- [ ] Onboarding flow design
- [ ] Avatar system taxonomy
- [ ] Matching algorithm design
- [ ] Sidequest mechanic design
- [ ] Chat & icebreaker design
- [ ] Tech stack selection
- [ ] Build phase

## Design Decisions to Refine

These areas need deeper design work before building:

1. **Sidequest triggers** — What exactly unlocks a real-world quest? Message count? Mutual opt-in? Time gate?
2. **Avatar item meaning** — How to signal personality without creating a new form of visual bias
3. **No-show handling** — Graceful failure state when someone doesn't show up to a meetup
4. **Match display language** — Fuzzy resonance labels vs exact percentages (avoiding false expectations)
5. **Safety & moderation** — Reporting, blocking, and safe meetup protocols for a university context

## Contributing

This project is in early design. Contributions to the design docs are welcome.

## License

TBD
