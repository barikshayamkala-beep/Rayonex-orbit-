# KlingMotion — Full Stack AI Video App

Kling API ke saath banaya gaya full-stack Next.js app jisme Motion Control, Image to Video, aur Text to Video features hain.

---

## Setup Karo (Step by Step)

### 1. Node.js Install karo
https://nodejs.org se Node.js 18+ download karo

### 2. Project folder mein jao
```bash
cd kling-app
```

### 3. Dependencies install karo
```bash
npm install
```

### 4. API Keys setup karo
```bash
# .env.local.example ko copy karo
cp .env.local.example .env.local
```

Ab `.env.local` file open karo aur apni **NAYI** Kling API keys daalo:
```
KLING_ACCESS_KEY=AagJdgDdTgbQda9gADApykP9MAKPRHJY
KLING_SECRET_KEY=Q8TgfrmQtbdQybgmY3LRYkAa4adffA9y
```

> ⚠️ IMPORTANT: Purani keys revoke karo aur nayi banao!
> Kabhi bhi keys GitHub ya chat mein share mat karo!

### 5. App run karo
```bash
npm run dev
```

Browser mein jao: **http://localhost:3000**

---

## Features

| Feature | Description |
|---------|-------------|
| **Motion Control** | Photo + reference video upload karo, AI wohi motion apply karega |
| **Image to Video** | Koi bhi image upload karo, AI usse animate karega |
| **Text to Video** | Sirf prompt likhke video banao |

## Production Deploy karo

### Vercel (Recommended - Free)
```bash
npm install -g vercel
vercel
```
Vercel dashboard mein environment variables set karo.

---

## File Structure

```
kling-app/
├── lib/
│   ├── auth.js          # JWT token generation
│   └── kling.js         # Kling API helpers
├── pages/
│   ├── api/
│   │   ├── img2video.js # Image to Video endpoint
│   │   ├── txt2video.js # Text to Video endpoint
│   │   ├── motion.js    # Motion Control endpoint
│   │   └── status.js    # Task polling endpoint
│   └── index.js         # Main UI
├── .env.local.example
├── next.config.js
└── package.json
```

---

## Kling API Keys Kahan Se Milenge?

1. https://klingai.com pe jao
2. Account banao
3. API > Access Keys mein jao
4. Nayi key generate karo
5. `.env.local` mein daalo

---

Made with ❤️ using Next.js + Kling AI API
