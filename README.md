# Chat-API Web Frontend

Modern responsive web interface for the reverse-engineered Chat-API.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Components**: Custom UI components inspired by shadcn/ui (Radix UI primitives)
- **Animation**: Framer Motion
- **State**: Zustand
- **Markdown**: react-markdown + remark-gfm
- **Syntax Highlighting**: react-syntax-highlighter
- **Icons**: Lucide React
- **Themes**: next-themes (dark/light mode)

## Features

- [x] Multi-model chat (23 models from APK)
- [x] Image generation
- [x] YouTube transcript
- [x] Web search
- [x] File upload
- [x] Markdown rendering with code syntax highlighting
- [x] Copy code button
- [x] Dark/light theme toggle
- [x] Responsive sidebar (mobile drawer)
- [x] Animated message transitions
- [x] Streaming response simulation

## Getting Started

```bash
# From Chat-API root
cd chat-web

# Install dependencies
npm install

# Run development server
npm run dev

# Open http://localhost:3000
```

## Deployment

### Free Tier (Core Features Only)

1. **Frontend**: Deploy to Vercel
   ```bash
   npm install -g vercel
   vercel
   ```

2. **Backend**: Next.js API routes handle proxy automatically — no separate backend needed.

### VPS Tier (All Features)

When ready for media download/transcription:
1. Move API routes to FastAPI server on VPS
2. Install `yt-dlp`, `openai-whisper`, `ffmpeg`
3. Point frontend to new backend URL via environment variable

## Project Structure

```
chat-web/
├── app/
│   ├── api/
│   │   ├── chat/route.ts       # Chat proxy
│   │   ├── image/route.ts      # Image generation proxy
│   │   ├── upload/route.ts     # File upload proxy
│   │   ├── transcript/route.ts # YouTube transcript proxy
│   │   └── search/route.ts     # Web search proxy
│   ├── components/
│   │   ├── ChatMessage.tsx     # Message bubble
│   │   ├── MessageInput.tsx    # Input + quick actions
│   │   ├── Sidebar.tsx         # Model selector + theme toggle
│   │   ├── TypingIndicator.tsx # Animated dots
│   │   └── CodeBlock.tsx       # Syntax highlighted code
│   ├── hooks/
│   │   └── useChat.ts          # Zustand store
│   ├── layout.tsx              # Root layout with theme
│   ├── page.tsx                # Main chat interface
│   └── globals.css             # Tailwind + custom styles
├── components/ui/              # UI components
├── lib/
│   └── utils.ts              # cn() helper
└── next.config.ts            # Next.js config
```

## Environment Variables

Create `.env.local`:

```env
# Optional: override backend URLs
NEXT_PUBLIC_API_BASE_URL=https://api-aichat.starnestsolution.com
NEXT_PUBLIC_API_FALLBACK_URL=https://api-akeyboard.starnestsolution.com
```

## Notes

- Signature generation happens server-side in API routes to avoid exposing the kid in client JS.
- The kid value in API routes is the test value from the APK. It may need updating if the backend rotates it.
- SSL verification is disabled (`rejectUnauthorized: false`) to match APK behavior.
