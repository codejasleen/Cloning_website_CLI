# 🤖 AGENT-CLI

<img width="1915" height="888" alt="Screenshot 2026-05-06 232504" src="https://github.com/user-attachments/assets/eda8085b-1b6b-4e9f-9f9c-41df0aafbfd4" />


> **A powerful, tool-equipped conversational agent for your terminal.** Built with Node.js and powered by the cutting-edge Llama models via Groq SDK.

---

## 🌟 Overview

**AGENT-CLI** is not just another chatbot; it is a fully autonomous agentic system designed to execute complex tasks in your local environment. It follows a robust **THINK-TOOL-OBSERVE** reasoning loop, allowing it to plan its actions, execute commands, and iterate based on real-world feedback.

Whether you need to build a high-fidelity landing page from scratch, fetch real-time weather data, or manage your local filesystem, AGENT-CLI handles the heavy lifting through its integrated toolset.

---

## ✨ Key Features

- 🏗️ **Autonomous Web Development**: Specialized in creating professional marketing landing pages with semantic HTML, modern CSS (Grid/Flexbox), and interactive JavaScript.
- 🛠️ **System Integration**: Execute shell commands, manage files, and automate local workflows directly from the chat.
- 🌐 **Real-time Tools**: 
  - **Weather**: Get current conditions for any city.
  - **GitHub**: Fetch detailed user profiles and repository info.
- 📂 **Project Workspace**: Automatically organizes output into a dedicated workspace for clean development.
- 🧠 **Advanced Reasoning**: Uses a multi-step planning architecture to break down complex requests into manageable tasks.

---

## 🚀 Quick Start

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- A [Groq API Key](https://console.groq.com/)

### 2. Installation
Clone the repository and install dependencies:
```bash
git clone https://github.com/your-username/AGENT-CLI.git
cd AGENT-CLI
npm install
```

### 3. Configuration
Create a `.env` file in the root directory:
```env
GROQ_API_KEY=your_api_key_here
GROQ_MODEL=llama-3.3-70b-versatile  # or llama-3.1-8b-instant
```

### 4. Run the Agent
```bash
npm start
```

---

## 🛠️ Toolset & Architecture

### The Reasoning Loop
The agent operates on a state-based architecture:
1. **START**: Acknowledges the user request.
2. **THINK**: The model plans the next logical step.
3. **TOOL**: The agent calls an internal function (e.g., `writeProjectFile`).
4. **OBSERVE**: The system provides the result of the tool execution back to the model.
5. **OUTPUT**: The final summary is presented to the user.

### Available Tools
| Tool | Description |
| :--- | :--- |
| `writeProjectFile` | Creates/Updates files in the workspace with complete content. |
| `executeCommand` | Runs shell commands on the local system. |
| `openHtmlInBrowser`| Instantly previews web projects in your default browser. |
| `getGithubDetails` | Retrieves structured data from the GitHub API. |
| `getTheWeather` | Fetches live weather updates via external API. |

---

## 📂 Project Structure

```text
AGENT-CLI/
├── src/
│   ├── index.js     # Core Agent logic & reasoning loop
│   └── tools.js     # Tool definitions & system integrations
├── output/          # Default workspace for generated projects
├── assets/          # Project images and documentation media
├── .env             # Environment configuration
└── package.json     # Node.js dependencies & scripts
```

---

## 🤝 Contributing

Contributions are welcome! If you have ideas for new tools or improvements to the reasoning engine:
1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---


