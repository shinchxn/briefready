import { askAI } from "./src/lib/aiExtractor";

const samples: [string, "website" | "app" | "design" | "copy"][] = [
  [
    "Build a modern website quickly. Can you also add a dashboard? We'll use our existing logo, no blog needed.",
    "website",
  ],
  [
    "We want a mobile app for ordering food. Users should log in with Google. Launch by March 15.",
    "app",
  ],
  [
    "Need 5 blog posts, around 800 words each, friendly tone for small business owners. Deliver as Google Docs.",
    "copy",
  ],
];

(async () => {
  for (const [text, type] of samples) {
    console.log("\n=== ", type, "===\n", text, "\n");
    console.log(JSON.stringify(await askAI(text, type), null, 2));
  }
})();
