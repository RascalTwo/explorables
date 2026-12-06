// routes.ts: which route an app and organization type take, and what each route's steps say.
export const APPS = [
  { id: "claude-desktop", name: "Claude Desktop chat" },
  { id: "claude-code", name: "Claude Code" },
  { id: "copilot", name: "GitHub Copilot", note: "VS Code, Visual Studio, Copilot CLI" },
  { id: "cursor", name: "Cursor" },
  { id: "codex", name: "Codex" },
] as const;
export type App = (typeof APPS)[number]["id"];
export type OrgType = "entra" | "standalone";
export type Route = "local" | "remote" | "remote-reg";
export type Os = "mac" | "windows";
export type Who = "you" | "ai" | "admin";
export interface Code {
  label: string;
  text: string;
}
export interface Step {
  title: string;
  who: Who;
  html: string;
  code: Code[];
}

export const ROUTES: Record<Route, { name: string; short: string; color: string; why: string }> = {
  local: {
    name: "Local server with a token",
    short: "Local + token",
    color: "var(--c5)",
    why: "Microsoft's program runs on your computer and starts with your app. You create a token, and renew it when it expires.",
  },
  remote: {
    name: "Remote server",
    short: "Remote",
    color: "var(--good)",
    why: "Microsoft hosts the server. You add its address and sign in through a browser, with no token to store.",
  },
  "remote-reg": {
    name: "Remote server with an app registration",
    short: "Remote + app registration",
    color: "var(--c4)",
    why: "Microsoft hosts the server, but this app first needs an Entra app registration, which can require an administrator's consent. If you can't get that, use the local route.",
  },
};

export function routeFor(app: App, org: OrgType): Route {
  if (org === "standalone" || app === "claude-desktop" || app === "codex") return "local";
  return app === "copilot" ? "remote" : "remote-reg";
}

/** Reduces whatever was typed or pasted to a bare organization name, safe to put in a command. */
export function normalizeOrg(input: string): string {
  const s = input.trim();
  const fromUrl =
    /dev\.azure\.com\/([^/?#\s]+)/iu.exec(s)?.[1] ??
    /^(?:https?:\/\/)?([^./\s]+)\.visualstudio\.com/iu.exec(s)?.[1];
  return (fromUrl ?? s).replaceAll(/[^A-Za-z0-9-]/gu, "").replace(/^-+/u, "");
}

export const fillOrg = (text: string, org: string): string =>
  text.replaceAll(/\bORG\b/gu, org || "ORG");

const SCRIPT = /^node <<'ADO_SETUP'\n[\s\S]*?\nADO_SETUP$/mu;

/** Pulls the setup script out of the prompt and fits it to one operating system and organization. */
export function scriptFor(prompt: string, os: Os, org: string): string {
  const script = SCRIPT.exec(prompt)?.[0];
  if (!script) throw new Error("setup script not found in prompt");
  const filled = script.replace('const ORG = "ORG"', `const ORG = "${org || "ORG"}"`);
  if (os === "mac") return filled;
  return filled.replace(/^node <<'ADO_SETUP'/u, "@'").replace(/\nADO_SETUP$/u, "\n'@ | node -");
}

const SERVER_ARGS = '["-y", "@azure-devops/mcp", "ORG", "--authentication", "pat"]';
const CONFIRM: Step = {
  title: "Restart and confirm",
  who: "you",
  html: `<p>Fully quit the app and reopen it, because tools only load when a session starts. On Windows, also quit from the system tray. Then ask it:</p>
    <blockquote>What are my projects and tasks in ADO?</blockquote>
    <p><strong>It worked if</strong> the app uses its Azure DevOps tools and names your real project. Then try:</p>
    <ul><li>List my open tasks in ADO.</li><li>Create a task in [project] called [title].</li><li>Mark task [number] as done.</li></ul>`,
  code: [],
};

function localConnect(app: App, os: Os, org: string, prompt: string): Step {
  const base = { title: "Connect the app", who: "ai" as const };
  if (app === "claude-desktop") {
    return {
      ...base,
      html: `<p>With the token still on your clipboard, run this in ${os === "mac" ? "Terminal" : "PowerShell"}. It checks the token against Azure DevOps, backs up the Claude Desktop config, and adds only the <code>azure-devops</code> entry. If it prints <code>FAILED</code>, nothing was changed.</p>`,
      code: [{ label: "Setup script", text: scriptFor(prompt, os, org) }],
    };
  }
  if (app === "claude-code") {
    const text =
      os === "mac"
        ? `claude mcp remove --scope user azure-devops 2>/dev/null; claude mcp add --scope user azure-devops --env PERSONAL_ACCESS_TOKEN="$(printf 'pat:%s' "$(pbpaste | tr -d '[:space:]')" | base64)" -- npx -y @azure-devops/mcp ORG --authentication pat`
        : `$t = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('pat:' + (Get-Clipboard).Trim())); claude mcp add --scope user azure-devops --env "PERSONAL_ACCESS_TOKEN=$t" -- npx -y @azure-devops/mcp ORG --authentication pat`;
    return {
      ...base,
      html: `<p>With the token still on your clipboard, run this. It reads the token from the clipboard, so it never appears in chat.</p>`,
      code: [{ label: "Add the server", text: fillOrg(text, org) }],
    };
  }
  const encode =
    os === "mac"
      ? `printf 'pat:%s' "$(pbpaste | tr -d '[:space:]')" | base64 | pbcopy`
      : `[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('pat:' + (Get-Clipboard).Trim())) | Set-Clipboard`;
  return {
    ...base,
    html: `<p>The server needs the token in base64. This swaps the clipboard's token for the encoded value. Then add a local MCP server in the app's own MCP settings, pasting that value in place of the placeholder. The file and format vary by app, so check its documentation or ask its AI.</p>`,
    code: [
      { label: "Encode the clipboard", text: encode },
      {
        label: "Server settings",
        text: fillOrg(
          `"azure-devops": {\n  "command": "npx",\n  "args": ${SERVER_ARGS},\n  "env": { "PERSONAL_ACCESS_TOKEN": "<paste the encoded value>" }\n}`,
          org,
        ),
      },
    ],
  };
}

export function stepsFor(route: Route, app: App, os: Os, org: string, prompt: string): Step[] {
  const page = `https://dev.azure.com/${org || "ORG"}`;
  if (route === "local") {
    return [
      {
        title: "Check Node.js",
        who: "ai",
        html: `<p>Node.js runs the local server. You need version 20 or later. If this fails or shows something older, install the LTS version from <a href="https://nodejs.org">nodejs.org</a>, then open a new window.</p>`,
        code: [{ label: "Check the version", text: "node -v" }],
      },
      {
        title: "Create a token",
        who: "you",
        html: `<ol><li>Open <a href="${page}/_usersSettings/tokens">your token page</a>, signed in with the account that belongs to the organization. If your browser is signed in to a different account, use a private window.</li>
          <li>Click <strong>New Token</strong> and name it.</li>
          <li>Under <strong>Organization</strong>, pick your one organization, not "All accessible organizations", which Microsoft is retiring.</li>
          <li>Set an expiration date. You'll repeat these steps when it passes.</li>
          <li>Click <strong>Show all scopes</strong>. For tasks, choose <strong>Work Items: Read &amp; write</strong> and <strong>Project and Team: Read</strong>. For code and pipelines, add those scopes. <strong>Full access</strong> lets your AI do anything your account can do in the organization.</li>
          <li>Click <strong>Create</strong> and copy the token. It's shown only once.</li></ol>
          <p class="guard"><strong>Keep the token out of chat.</strong> Chats are stored, so if you paste it into one, revoke it and create a new one.</p>`,
        code: [],
      },
      localConnect(app, os, org, prompt),
      CONFIRM,
    ];
  }
  const signIn: Step = {
    title: "Sign in",
    who: "you",
    html:
      app === "claude-code"
        ? `<p>Restart Claude Code, run <code>/mcp</code>, and complete the browser sign-in with your Entra account.</p>`
        : `<p>Complete the sign-in the app prompts for, using your Entra account.</p>`,
    code: [],
  };
  if (route === "remote") {
    return [
      {
        title: "Confirm your organization",
        who: "ai",
        html: `<p>The remote server only works with an organization connected to Microsoft Entra. Check using <em>Which type do I have?</em> above.</p>`,
        code: [],
      },
      {
        title: "Add the server",
        who: "ai",
        html: `<p>Add an HTTP MCP server with this address in the app's MCP settings. Microsoft's <a href="https://learn.microsoft.com/en-us/azure/devops/mcp-server/remote-mcp-server">remote server page</a> has the current steps for each app.</p>`,
        code: [
          {
            label: "Server settings",
            text: fillOrg(
              `"ado": {\n  "type": "http",\n  "url": "https://mcp.dev.azure.com/ORG"\n}`,
              org,
            ),
          },
        ],
      },
      signIn,
      CONFIRM,
    ];
  }
  return [
    {
      title: "Register an Entra app",
      who: "admin",
      html: `<p>Follow the section for your app on <a href="https://learn.microsoft.com/en-us/azure/devops/mcp-server/remote-mcp-server">Microsoft's remote server page</a>. You'll create an app registration, add a redirect URI, turn on public client flows, add the Azure DevOps MCP permissions, and grant admin consent. For Claude Code, the redirect URI is <code>http://localhost:3118/callback</code>. Then copy the <strong>Application (client) ID</strong>.</p>
        <p>If you can't register an app or grant consent, ask a tenant administrator, or use the local route.</p>`,
      code: [],
    },
    {
      title: "Add the server",
      who: "ai",
      html:
        app === "claude-code"
          ? `<p>Replace <code>CLIENT_ID</code> with the ID you copied.</p>`
          : `<p>Add the server in Cursor's MCP settings as Microsoft's page describes, using this address and the ID you copied.</p>`,
      code:
        app === "claude-code"
          ? [
              {
                label: "Add the server",
                text: fillOrg(
                  "claude mcp add --scope user --transport http ado https://mcp.dev.azure.com/ORG --client-id CLIENT_ID --callback-port 3118",
                  org,
                ),
              },
            ]
          : [{ label: "Server address", text: fillOrg("https://mcp.dev.azure.com/ORG", org) }],
    },
    signIn,
    CONFIRM,
  ];
}
