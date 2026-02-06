require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const { GoogleGenerativeAI } = require("@google/generative-ai");

if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY in environment variables");
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());

app.get("/",(req,res) => {
    res.send("Welcome to the Git Commit Message Generator API! Send a POST request to /api/generate-commit-message with the git diff and file information to get a professional commit message.");
});

app.post("/api/generate-commit-message", async (req, res) => {
  const { diff, filesChanged, fileCount, firstCommit } = req.body;

  if (!diff || !filesChanged || fileCount === undefined || firstCommit === undefined) {
    return res.status(400).json({ error: "diff, filesChanged, fileCount, and firstCommit are required" });
  }

 
  async function generateCommitMessage(diff, filesChanged, fileCount, firstCommit) {
    const prompt = `
   You are a senior software engineer writing professional Git commit messages.
  
  Analyze the git diff and file list.
  
   IMPORTANT CONTEXT:
   - firstCommit = ${firstCommit}
   - numberOfFilesChanged = ${fileCount}
  
   RULES FOR FIRST COMMIT:
   If firstCommit is TRUE:
     • DO NOT say "initialize project"
     • DO NOT assume a new project
     • Instead, describe what kind of project structure or features are being added
     • Example: "feat: add React frontend with routing and components"
  
   GENERAL RULES:
   • Be specific about functionality or structure added
   • Mention technologies, modules, or major features when visible
   • Avoid vague messages like "add new functionality"
  
   Allowed types:
   feat, fix, refactor, chore, docs, style, test
  
   FORMAT:
   type: specific description
  
   Examples:
   feat: add Express server with authentication routes
   feat: add React dashboard with booking components
   fix: correct API error handling in payment route
   docs: add project setup instructions
  
   Files changed:
   ${filesChanged}
  
   Git diff:
   ${diff}
  
   Output ONLY the commit message.
   `;

    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text().trim();
    } catch (err) {
      console.log("⚠️ Gemini failed:", err.message);
      return "chore: update project files";
    }
  }

  try {
    const commitMessage = await generateCommitMessage(diff, filesChanged, fileCount, firstCommit);
    res.json({ commitMessage });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
