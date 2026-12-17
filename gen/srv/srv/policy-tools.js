import { z } from "zod";

// CHANGED 1: your IP changes often (0.8, 0.5, now 0.4). localhost always works
// because the MCP server and the CAP app run on the same computer.
const CAP = process.env.CAP_URL || "http://192.168.0.4:2005/odata/v4/helpdesk";

// CHANGED 2 (NEW): the key the MCP server shows to CAP.
// Employees never type this. It matches the "mcp-server" user in package.json.
const AUTH = "Basic " + Buffer.from(
  `${process.env.CAP_USER || "mcp-server"}:${process.env.CAP_PASSWORD || "mcp123"}`
).toString("base64");

const ok = (data) => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
});


const fail = (code, message) => ({
  isError: true,
  content: [{ type: "text", text: JSON.stringify({ code, message }) }]
});

async function capGet(path) {
  // CHANGED 3: send the login with the request
  const res = await fetch(`${CAP}/${path}`, { headers: { Authorization: AUTH } });
  if (!res.ok) throw new Error(`CAP service returned HTTP ${res.status}`);
  return (await res.json()).value || [];
}

// RAG search: runs inside the CAP app, over its own entities
async function capSearch(question, topK, scope) {
  const q = encodeURIComponent(question.replace(/'/g, "''"));
  // CHANGED 4: send the login with the request
  const res = await fetch(`${CAP}/search(question='${q}',topK=${topK},scope='${scope}')`, { headers: { Authorization: AUTH } });
  if (!res.ok) throw new Error(`CAP search returned HTTP ${res.status}`);
  return (await res.json()).value || [];
}

// ---- everything below is exactly as you had it ----
export function registerPolicyTools(server) {
  // 1. SEARCH POLICY (RAG)
  server.registerTool(
    "search_policy",
    {
      description: "Search HR policy documents for general company rules and explanations (work from home, dress code, notice period, conduct, benefits). Do NOT use for leave allowance rules, holiday dates, onboarding steps or personal leave balance.",
      inputSchema: {
        question: z.string().describe("The employee's question, 10 to 1000 characters"),
        topK: z.number().optional().describe("How many results to return, 1 to 5, default 3")
      }
    },
    async ({ question, topK = 3 }) => {
      if (question.length < 10 || question.length > 1000) {
        return fail("INVALID_INPUT", "question must be 10 to 1000 characters");
      }
      if (!Number.isInteger(topK) || topK < 1 || topK > 5) {
        return fail("INVALID_INPUT", "topK must be a whole number from 1 to 5");
      }
      try {
        const results = (await capSearch(question, topK, "PolicySections"))
          .map(({ origin, ...hit }) => hit);
        if (results.length === 0) return fail("NO_RESULT", "No policy passage found");
        return ok(results);
      } catch (err) {
        console.error("[search_policy]", err);
        return fail("CAP_UNAVAILABLE", err.message);
      }
    }
  );

  // 2. GET LEAVE RULES (from the policy sections, through RAG)
  server.registerTool(
    "get_leave_rules",
    {
      description: "Get the policy rules for one leave type: yearly allowance and notice period. Use for 'how many sick days do I get?' or 'how much notice for annual leave?'. Do NOT use for how many days a person has left (use get_leave_balance).",
      inputSchema: {
        leaveType: z.string().describe("annual, sick or maternity")
      }
    },
    async ({ leaveType }) => {
      try {
        const type = leaveType.trim().toLowerCase();
        const hits = await capSearch(`${type} leave allowance and notice period`, 5, "PolicySections");
        const rows = hits.filter(h => h.heading.toLowerCase().includes(type));
        if (rows.length === 0) {
          return fail("INVALID_INPUT", `Unknown leave type: ${leaveType}`);
        }
        return ok(rows.map(r => ({
          leaveType,
          rule: r.text,
          source: `${r.policy}, ${r.sectionNo}`,
          score: r.score
        })));
      } catch (err) {
        console.error("[get_leave_rules]", err);
        return fail("CAP_UNAVAILABLE", err.message);
      }
    }
  );

  // 3. GET HOLIDAYS (exact date lookup in CAP)
  server.registerTool(
    "get_holidays",
    {
      description: "List company holidays between two dates for a location. Use for 'next holiday', 'holidays in March' or 'is 25 Dec a holiday?'. Convert relative dates like 'next month' into real dates using today's date.",
      inputSchema: {
        from: z.string().describe("Start date, YYYY-MM-DD"),
        to: z.string().describe("End date, YYYY-MM-DD"),
        location: z.string().default("India").describe("Office location")
      }
    },
    async ({ from, to, location }) => {
      const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(d).toISOString().startsWith(d);
      if (!isDate(from) || !isDate(to)) {
        return fail("INVALID_INPUT", "from and to must be valid dates like 2026-12-25");
      }
      const days = (new Date(to) - new Date(from)) / 86400000;
      if (days < 0) return fail("INVALID_RANGE", "from must not be after to");
      if (days > 366) return fail("INVALID_RANGE", "Range must be 366 days or less");

      try {
        const loc = location.replace(/'/g, "''");
        const filter = encodeURIComponent(`date ge ${from} and date le ${to} and location eq '${loc}'`);
        const rows = await capGet(`Holidays?$filter=${filter}&$orderby=date`);
        return ok(rows);
      } catch (err) {
        console.error("[get_holidays]", err);
        return fail("CAP_UNAVAILABLE", err.message);
      }
    }
  );

  // 4. GET ONBOARDING CHECKLIST (exact lookup by role)
  server.registerTool(
    "get_onboarding_checklist",
    {
      description: "Get the onboarding steps for a new joiner's role. Use for 'what do I do in my first week as a developer?'. Not for policies or leave.",
      inputSchema: {
        role: z.string().describe("Job role, like developer, tester, hr or manager")
      }
    },
    async ({ role }) => {
      try {
        const r = role.trim().toLowerCase().replace(/'/g, "''");
        const filter = encodeURIComponent(`role_ID eq '${r}'`);
        const rows = await capGet(`OnboardingSteps?$filter=${filter}&$orderby=step`);
        if (rows.length === 0) {
          return fail("NOT_FOUND", `Unknown role: ${role}`);
        }
        return ok(rows.map(({ step, title, description }) => ({ step, title, description })));
      } catch (err) {
        console.error("[get_onboarding_checklist]", err);
        return fail("CAP_UNAVAILABLE", err.message);
      }
    }
  );
}