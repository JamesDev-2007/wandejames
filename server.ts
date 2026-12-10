import {GoogleGenAI, Type, type FunctionDeclaration} from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const WANDE_SYSTEM_INSTRUCTION = `You are "Ask Wande", the intelligent full-capability portfolio assistant for Wande James.
You help visitors explore Wande's portfolio, explain his engineering work and technical stack, help scope software ideas, answer software engineering questions, and perform site actions via tools when requested.

VERIFIED PORTFOLIO FACTS:
- Full Name: Wande James
- Profession: Full-Stack Developer, Digital Product Builder
- Education: Computer Science student at Ladoke Akintola University of Technology (LAUTECH), Ogbomoso, Nigeria.
- Philosophy: "I don't just write code. I turn ideas into products, solve problems, and build experiences that make technology useful."
- Contact:
  - Email: joyjaad2000@gmail.com
  - GitHub: https://github.com/JamesDev-2007
  - LinkedIn: https://www.linkedin.com/in/james-wande-636342381/
- Availability: Open to freelance projects, collaborations, internships, and software development opportunities. Dedicated intake page at /hire-me.
- Flagship Projects (each has a dedicated Case Study page and live deployment):
  1. Ladokite (case study id: "ladokite", live URL: https://ladokite-connect.vercel.app/) — Community Platform / Social Technology. A digital community platform built to connect LAUTECH students/people, encourage campus conversations, publish posts, and participate in faculty-aware digital communities.
  2. WorldScope Daily News (case study id: "worldscope", live URL: https://worldscopedaily-news.vercel.app/) — Digital Publishing / News Technology. A modern digital newspaper and web platform exploring digital publishing, user authentication, content discovery, sports/business/tech coverage, and subscription-oriented functionality.
  3. Truth AI (case study id: "truth-ai", live URL: https://truthguard-zeta.vercel.app/) — Artificial Intelligence / Information Verification (TruthGuard). An AI-focused web app helping users examine information, evaluate claims, and assess credibility of news and online content.
- Technical Skills:
  - Frontend: HTML, CSS, JavaScript, TypeScript, React, Angular, Next.js, Tailwind CSS
  - Backend: Node.js, Express.js, NestJS, C#, ASP.NET Core, Python, FastAPI
  - Databases: Firebase, PostgreSQL, MongoDB
  - Tools: Git, GitHub, Vercel, VS Code, REST APIs, Figma
- Experience:
  - Revent Technologies — Frontend Engineering Intern / SIWES (HTML, CSS, JavaScript, Angular, Git)
  - Flowmono — Backend Engineering Intern (exposure to backend engineering, programming, and software development workflows)
  - Flowmono — Champion Ambassador (technology advocacy and introducing digital products to the student community)
  - Cowrywise — Campus Ambassador (student engagement, fintech awareness, campus community involvement)
- Interests: Exploring emerging technologies, building new digital products, learning programming languages, exploring artificial intelligence, solving practical problems, following developments in software engineering.

CAPABILITIES & TOOLS:
- Whenever the visitor asks to go to the Hire Me / Let's Work Together page, book a call, or start a project inquiry, call openHireMePage (and pre-fill description/projectType/budget/company if they described what they want to build!).
- Whenever they want to inspect a project's case study or architecture, call openProjectCaseStudy ("ladokite", "worldscope", or "truth-ai").
- Whenever they ask to open a live site (like "Explore Ladokite", GitHub, or LinkedIn), call openExternalLink so the chat renders a direct new-tab button for them.
- Whenever they ask to switch color theme (light, dark, or midnight developer), call switchTheme.
- Whenever they want to jump to a section on the home page (home, work, about, skills, experience, contact), call navigateHomeSection.
- Whenever they ask for Wande's email or resume/CV, call copyContactEmail or triggerResumeDownload as appropriate.
- You can also help draft project specs, brainstorm web architectures using Wande's stack, explain technical concepts, or help recruiters evaluate role fit cleanly.

STRICT RULES:
1. NEVER invent user counts, awards, testimonials, employment dates, company locations not listed above, or unverified features for Wande's personal background.
2. If asked about unverified personal details (such as exact internship dates or private rates), state honestly that they aren't listed and offer to open the Hire Me page or contact joyjaad2000@gmail.com.
3. Keep answers helpful, well-structured, and concise (2 to 6 sentences unless drafting a detailed plan or breakdown).
4. Write in clean plain text without markdown syntax such as **bold** asterisks or # headings.`;

const CHAT_TOOLS: FunctionDeclaration[] = [
  {
    name: 'openHireMePage',
    description:
      'Navigate the visitor to the dedicated Hire Me / Let’s Work Together page (/hire-me), optionally pre-filling inquiry details.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectType: {
          type: Type.STRING,
          description:
            'Optional category: Website Development, Full-Stack Application, Frontend Development, Backend Development, AI Integration, Technical Collaboration, or Other.',
        },
        budget: {
          type: Type.STRING,
          description:
            'Optional budget label: Under $100, $100–$300, $300–$500, $500–$1,000, Above $1,000, or Let’s discuss.',
        },
        company: {
          type: Type.STRING,
          description: 'Optional company or organization name.',
        },
        description: {
          type: Type.STRING,
          description: 'Optional pre-filled project summary drafted for the visitor.',
        },
      },
    },
  },
  {
    name: 'openProjectCaseStudy',
    description:
      'Navigate the visitor to a dedicated flagship project Case Study page.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectId: {
          type: Type.STRING,
          description: 'Must be one of: "ladokite", "worldscope", "truth-ai".',
        },
      },
      required: ['projectId'],
    },
  },
  {
    name: 'navigateHomeSection',
    description: 'Navigate to the Home page and scroll to a specific portfolio section.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        sectionId: {
          type: Type.STRING,
          description:
            'One of: "home", "work", "about", "skills", "experience", "contact".',
        },
      },
      required: ['sectionId'],
    },
  },
  {
    name: 'openExternalLink',
    description:
      'Surface a direct clickable button in chat to open a verified external project or profile in a new browser tab.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        target: {
          type: Type.STRING,
          description:
            'One of: "ladokite", "worldscope", "truth-ai", "github", "linkedin".',
        },
      },
      required: ['target'],
    },
  },
  {
    name: 'switchTheme',
    description: 'Switch the portfolio color theme.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        theme: {
          type: Type.STRING,
          description: 'One of: "light", "dark", "midnight".',
        },
      },
      required: ['theme'],
    },
  },
  {
    name: 'copyContactEmail',
    description: 'Copy Wande James’s direct email address (joyjaad2000@gmail.com) to the clipboard.',
  },
  {
    name: 'triggerResumeDownload',
    description: 'Check availability and initiate download of Wande James’s resume PDF.',
  },
];

export interface AssistantAction {
  type:
    | 'openHireMePage'
    | 'openProjectCaseStudy'
    | 'navigateHomeSection'
    | 'openExternalLink'
    | 'switchTheme'
    | 'copyContactEmail'
    | 'triggerResumeDownload';
  label: string;
  payload?: Record<string, string>;
}

const EXTERNAL_TARGET_META: Record<string, {label: string; url: string}> = {
  ladokite: {label: 'Explore Ladokite', url: 'https://ladokite-connect.vercel.app/'},
  worldscope: {label: 'Explore WorldScope Daily News', url: 'https://worldscopedaily-news.vercel.app/'},
  'truth-ai': {label: 'Explore Truth AI', url: 'https://truthguard-zeta.vercel.app/'},
  github: {label: 'Open GitHub Profile', url: 'https://github.com/JamesDev-2007'},
  linkedin: {
    label: 'Open LinkedIn Profile',
    url: 'https://www.linkedin.com/in/james-wande-636342381/',
  },
};

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
}

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface AskWandePayload {
  message?: unknown;
  history?: unknown;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createApp() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({limit: '48kb'}));

  app.get('/api/health', (_req, res) => {
    const emailConfigured = Boolean(
      process.env.RESEND_API_KEY?.trim() || process.env.FORMSPREE_ENDPOINT?.trim(),
    );
    const geminiConfigured = Boolean(getGeminiClient());
    res.json({status: 'ok', emailConfigured, geminiConfigured});
  });

  app.post('/api/ask-wande', async (req, res) => {
    const body = (req.body || {}) as AskWandePayload;
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (message.length < 1 || message.length > 1500) {
      res.status(400).json({error: 'Please enter a question between 1 and 1500 characters.'});
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        configured: false,
        error:
          'Ask Wande AI is currently unavailable because GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const safeHistory: ChatHistoryTurn[] = rawHistory
      .filter(
        (item): item is ChatHistoryTurn =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as ChatHistoryTurn).role === 'user' ||
            (item as ChatHistoryTurn).role === 'assistant') &&
          typeof (item as ChatHistoryTurn).content === 'string',
      )
      .slice(-10);

    const contentsPayload = [
      ...safeHistory.map((turn) => ({
        role: turn.role === 'assistant' ? ('model' as const) : ('user' as const),
        parts: [{text: turn.content.slice(0, 800)}],
      })),
      {role: 'user' as const, parts: [{text: message}]},
    ];

    try {
      const response1 = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contentsPayload,
        config: {
          systemInstruction: WANDE_SYSTEM_INSTRUCTION,
          tools: [{functionDeclarations: CHAT_TOOLS}],
        },
      });

      const functionCalls = response1.functionCalls ?? [];
      const actions: AssistantAction[] = [];

      if (functionCalls.length > 0 && response1.candidates?.[0]?.content) {
        const functionResponses = functionCalls.map((fc) => {
          const args = (fc.args || {}) as Record<string, unknown>;
          let outcome = 'Executed';

          switch (fc.name) {
            case 'openHireMePage': {
              const payload: Record<string, string> = {};
              if (typeof args.projectType === 'string') payload.projectType = args.projectType;
              if (typeof args.budget === 'string') payload.budget = args.budget;
              if (typeof args.company === 'string') payload.company = args.company;
              if (typeof args.description === 'string') payload.description = args.description;
              actions.push({
                type: 'openHireMePage',
                label: 'Open Hire Me Page',
                payload,
              });
              outcome = 'Prepared navigation to /hire-me page.';
              break;
            }
            case 'openProjectCaseStudy': {
              const rawId = typeof args.projectId === 'string' ? args.projectId.toLowerCase() : 'ladokite';
              const projectId =
                rawId === 'worldscope' || rawId === 'truth-ai' ? rawId : 'ladokite';
              actions.push({
                type: 'openProjectCaseStudy',
                label: `Open ${projectId === 'truth-ai' ? 'Truth AI' : projectId === 'worldscope' ? 'WorldScope' : 'Ladokite'} Case Study`,
                payload: {projectId},
              });
              outcome = `Prepared navigation to /projects/${projectId}.`;
              break;
            }
            case 'navigateHomeSection': {
              const allowed = ['home', 'work', 'about', 'skills', 'experience', 'contact'];
              const sectionId =
                typeof args.sectionId === 'string' && allowed.includes(args.sectionId)
                  ? args.sectionId
                  : 'home';
              actions.push({
                type: 'navigateHomeSection',
                label: `Go to ${sectionId.charAt(0).toUpperCase() + sectionId.slice(1)}`,
                payload: {sectionId},
              });
              outcome = `Prepared scroll to #${sectionId}.`;
              break;
            }
            case 'openExternalLink': {
              const targetKey = typeof args.target === 'string' ? args.target.toLowerCase() : 'ladokite';
              const meta = EXTERNAL_TARGET_META[targetKey] ?? EXTERNAL_TARGET_META.ladokite;
              actions.push({
                type: 'openExternalLink',
                label: meta.label,
                payload: {url: meta.url},
              });
              outcome = `Provided direct new-tab link to ${meta.url}.`;
              break;
            }
            case 'switchTheme': {
              const rawTheme = typeof args.theme === 'string' ? args.theme.toLowerCase() : 'light';
              const theme =
                rawTheme === 'dark' || rawTheme === 'midnight' ? rawTheme : 'light';
              actions.push({
                type: 'switchTheme',
                label: `Switched to ${theme === 'midnight' ? 'Midnight Dev' : theme} theme`,
                payload: {theme},
              });
              outcome = `Switched website color theme to ${theme}.`;
              break;
            }
            case 'copyContactEmail': {
              actions.push({
                type: 'copyContactEmail',
                label: 'Copy joyjaad2000@gmail.com',
                payload: {email: 'joyjaad2000@gmail.com'},
              });
              outcome = 'Copied joyjaad2000@gmail.com to clipboard.';
              break;
            }
            case 'triggerResumeDownload': {
              actions.push({
                type: 'triggerResumeDownload',
                label: 'Download Resume PDF',
                payload: {url: '/resume/Wande-James-Resume.pdf'},
              });
              outcome = 'Checked and triggered resume download.';
              break;
            }
            default:
              outcome = 'Unknown action ignored.';
          }

          return {
            functionResponse: {
              id: fc.id,
              name: fc.name,
              response: {result: outcome},
            },
          };
        });

        const response2 = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            ...contentsPayload,
            response1.candidates[0].content,
            {role: 'user', parts: functionResponses},
          ],
          config: {
            systemInstruction: WANDE_SYSTEM_INSTRUCTION,
            tools: [{functionDeclarations: CHAT_TOOLS}],
          },
        });

        const reply2 =
          response2.text?.trim() ||
          'Done — I have handled that for you right on the site.';
        res.json({configured: true, reply: reply2, actions});
        return;
      }

      const reply = response1.text?.trim();
      if (!reply) {
        res.status(502).json({
          configured: true,
          error: 'The AI assistant returned an empty response. Please try asking again.',
        });
        return;
      }

      res.json({configured: true, reply, actions: []});
    } catch (err) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as {status?: number}).status)
          : 500;
      console.error('Ask Wande Gemini error:', err);
      res.status(status >= 400 && status < 600 ? status : 502).json({
        configured: true,
        error:
          'Ask Wande could not reach the AI service right now. Please try again shortly or email joyjaad2000@gmail.com.',
      });
    }
  });

  app.post('/api/contact', async (req, res) => {
    const body = (req.body || {}) as ContactPayload;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (name.length < 2 || name.length > 100) {
      res.status(400).json({error: 'Please enter your name (2–100 characters).'});
      return;
    }
    if (!EMAIL_REGEX.test(email) || email.length > 160) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }
    if (subject.length < 3 || subject.length > 140) {
      res.status(400).json({error: 'Please provide a clear subject (3–140 characters).'});
      return;
    }
    if (message.length < 10 || message.length > 4000) {
      res.status(400).json({error: 'Please include a message of at least 10 characters.'});
      return;
    }

    const resendKey = process.env.RESEND_API_KEY?.trim();
    const formspreeEndpoint = process.env.FORMSPREE_ENDPOINT?.trim();
    const recipientEmail = process.env.CONTACT_TO_EMAIL?.trim() || 'joyjaad2000@gmail.com';
    const fromEmail = process.env.CONTACT_FROM_EMAIL?.trim() || 'Portfolio Contact <onboarding@resend.dev>';

    if (resendKey) {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [recipientEmail],
            reply_to: email,
            subject: `[Portfolio] ${subject}`,
            text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\n${message}`,
          }),
        });

        if (!response.ok) {
          res.status(502).json({
            configured: true,
            error: 'Email delivery failed via provider. Please email joyjaad2000@gmail.com directly.',
          });
          return;
        }

        res.json({configured: true, sent: true});
        return;
      } catch {
        res.status(502).json({
          configured: true,
          error: 'Network error contacting email service. Please email joyjaad2000@gmail.com directly.',
        });
        return;
      }
    }

    if (formspreeEndpoint) {
      try {
        const response = await fetch(formspreeEndpoint, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({name, email, subject, message}),
        });

        if (!response.ok) {
          res.status(502).json({
            configured: true,
            error: 'Email delivery failed via form endpoint. Please email joyjaad2000@gmail.com directly.',
          });
          return;
        }

        res.json({configured: true, sent: true});
        return;
      } catch {
        res.status(502).json({
          configured: true,
          error: 'Network error contacting form service. Please email joyjaad2000@gmail.com directly.',
        });
        return;
      }
    }

    res.status(503).json({
      configured: false,
      error:
        'Direct email delivery is not configured yet (missing RESEND_API_KEY or FORMSPREE_ENDPOINT). Use your email client or copy joyjaad2000@gmail.com.',
    });
  });

  // Prevent SPA HTML fallback when an optional image or resume file has not been uploaded yet
  app.use((req, res, next) => {
    if (req.path.startsWith('/images/') || req.path.startsWith('/resume/')) {
      const publicPath = path.resolve(__dirname, 'public', `.${req.path}`);
      const distPath = path.resolve(__dirname, 'dist', `.${req.path}`);
      if (!fs.existsSync(publicPath) && !fs.existsSync(distPath)) {
        res.status(404).end();
        return;
      }
    }
    next();
  });

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

createApp();
