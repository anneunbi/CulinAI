# 🍳 CulinAI - AI-Powered Recipe Generator

[![Next.js](https://img.shields.io/badge/Next.js-15.5.31-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.2-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.3.5-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Replicate](https://img.shields.io/badge/Replicate-AI-FF6B6B?style=for-the-badge)](https://replicate.com/)

> **Turn Your Fridge Into Delicious Recipes** 🥕🥩🥚

## 🌟 Overview

CulinAI is an intelligent web application that transforms your available ingredients into personalized recipes using cutting-edge AI technology. Simply upload a photo of your fridge or ingredients, and our AI will analyze what you have and generate delicious, customized recipes.

### ✨ Key Features

- **Fridge photo or typed list** - Photos of any size are shrunk in the browser, and you can correct what the AI spotted
- **Recipes around what you have** - With diet, allergy, time, cuisine and serving choices
- **Step-by-step cooking** - One large step at a time, with timers and the screen kept on
- **Have and need to buy** - Missing ingredients go to a shopping list with one tap
- **Saved recipes** - Kept in your browser, with their pictures, and no account needed
- **Share and print** - A share link carries the whole recipe

## 🎯 Perfect For

- **Home Cooks** who want to try new recipes
- **Busy Professionals** looking for quick meal ideas
- **Budget-Conscious** individuals who want to reduce food waste
- **Creative Chefs** seeking inspiration from available ingredients
- **Anyone** who asks "What can I cook with what I have?"

## 🚀 Live Demo

https://github.com/user-attachments/assets/5434a5c6-a962-4746-9ee1-0c0ed4d7aa8c

**🌐 Production Site**: [Deployed on Vercel](https://culinai.vercel.app/)

**💻 Local Development**: `http://localhost:3000`

## 🏗️ Tech Stack

### **Frontend**

- **Next.js 15.5.31** - React framework with server-side rendering
- **TypeScript 5.9.2** - Type-safe JavaScript development
- **Tailwind CSS 3.3.5** - Utility-first CSS framework
- **React 18.2.0** - Modern React with hooks and concurrent features

### **Backend & AI**

- **Replicate API** - Runs every AI model, with one API token
- **GPT-5.6 Luna** (`openai/gpt-5.6-luna`) - Spots ingredients and writes recipes
- **FLUX schnell** (`black-forest-labs/flux-schnell`) - Makes the recipe pictures
- **Next.js API Routes** - Keep the prompts, limits and API token on the server

### **Development Tools**

- **ESLint** - Code quality and consistency
- **PostCSS** - CSS processing and optimization
- **Autoprefixer** - Automatic vendor prefixing

## 📁 Project Structure

```
CulinAI/
├── 📁 pages/            # Home, recipe, cook, saved, shopping and privacy pages
│   └── 📁 api/          # start/* begins an AI run, jobs/* reports on it
├── 📁 components/       # Shared pieces of the interface
├── 📁 lib/              # Recipe format, browser storage, timers, share links
├── 📁 server/           # AI prompts and usage limits
├── 📁 tests/            # Unit tests
└── 📁 public/food/      # Ingredient drawings
```

## 🚀 Quick Start

### **Prerequisites**

- **Node.js** 18.0 or higher
- **npm** or **yarn** package manager
- **Replicate API Token** ([Get one here](https://replicate.com/account#token))

### **1. Clone the Repository**

```bash
git clone https://github.com/anneunbi/CulinAI.git
cd CulinAI
```

### **2. Install Dependencies**

```bash
npm install
```

### **3. Environment Setup**

Create a `.env.local` file in the root directory:

```env
REPLICATE_API_TOKEN=your_replicate_api_token_here
```

Optional settings:

| Variable | Default | What it does |
| --- | --- | --- |
| `CULINAI_TEXT_MODEL` | `openai/gpt-5.6-luna` | The Replicate model that reads photos and writes recipes. `openai/gpt-5.6-terra` is stronger and costs about twelve times as much. |
| `CULINAI_HOURLY_LIMIT` | `60` | Most AI runs per hour on your Replicate account, up to 100. A recipe from a photo takes three. |
| `CULINAI_VISITOR_LIMIT` | `20` | Most AI runs per visitor in ten minutes. Approximate, because each server counts separately. |

### **4. Run Development Server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### **5. Build for Production**

```bash
npm run build
npm start
```

## 🌐 Deployment

### **Vercel (Recommended)**

1. **Connect Repository**: Import your GitHub repo to [Vercel](https://vercel.com)
2. **Environment Variables**: Add `REPLICATE_API_TOKEN` in Vercel dashboard
3. **Auto-Deploy**: Every push to main branch triggers automatic deployment

### **Other Platforms**

- **Netlify**: Supports Next.js with serverless functions
- **Railway**: Good for full-stack applications
- **AWS/GCP**: Enterprise-grade deployment options

## 🔧 API Endpoints

Starting a run (each is limited per visitor and per hour, and takes no prompt):

- **POST** `/api/start/ingredients` - `{ image }`, a data URL
- **POST** `/api/start/recipe` - `{ ingredients, preferences, notThese }`
- **POST** `/api/start/picture` - `{ recipeJob }`, the id of a finished recipe run

Following it:

- **GET** `/api/jobs/[id]` - Status, and the result when done
- **DELETE** `/api/jobs/[id]` - Cancel it
- **GET** `/api/jobs/[id]/picture` - The finished picture

## 🎨 Customization

### **Styling**

- **Colors and font**: `tailwind.config.js`
- **Ingredient drawings**: add an SVG to `public/food/` and a line to `lib/food-art.ts`

### **AI Models**

- **Models and prompts**: `server/ai.ts`
- **Recipe format**: `lib/recipe.ts`

## 🤝 Contributing

We welcome contributions! Here's how you can help:

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### **Development Guidelines**

- Follow TypeScript best practices
- Use Tailwind CSS for styling
- Maintain responsive design
- Test API endpoints thoroughly
- Update documentation for new features

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Replicate** for providing powerful AI models
- **Next.js** team for the excellent framework
- **Tailwind CSS** for the utility-first CSS approach
- **OpenAI** for GPT-5.6
- **Black Forest Labs** for FLUX
- **Tech@NYU** (Leia Yun, Phoebe Huang, Ann Lee, Ryan Kawahara (Tutor)) for initial project ideation & mentorship support!

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/anneunbi/CulinAI/issues)
- **Discussions**: [GitHub Discussions](https://github.com/anneunbi/CulinAI/discussions)
- **Email**: [Contact via GitHub](https://github.com/anneunbi)

## 🔮 Roadmap

- [ ] **User Accounts** - Saved recipes on every device
- [ ] **Social Features** - Share recipes and cooking experiences
- [ ] **Mobile App** - Native iOS and Android applications
- [ ] **Voice Commands** - Hands-free recipe navigation
- [ ] **Nutritional Information** - Detailed nutritional analysis

---

<div align="center">

**Made with ❤️ for food lovers everywhere**

_Turn your ingredients into culinary masterpieces with the power of AI_

[![GitHub stars](https://img.shields.io/github/stars/anneunbi/CulinAI?style=social)](https://github.com/anneunbi/CulinAI/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/anneunbi/CulinAI?style=social)](https://github.com/anneunbi/CulinAI/network/members)
[![GitHub issues](https://img.shields.io/github/issues/anneunbi/CulinAI)](https://github.com/anneunbi/CulinAI/issues)

</div>
