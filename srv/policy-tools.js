// ============================================================
// OLD HEADER (kept for reference, no longer used)
// The tools used to call the CAP app over OData. They now read
// the data that lives inside this MCP server (db/data/*.csv).
// ============================================================
// import { z } from "zod";
//
// const CAP = process.env.CAP_URL || "http://192.168.0.4:2005/odata/v4/helpdesk";
//
// const ok = (data) => ({
//   content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
// });
//
// const fail = (code, message) => ({
//   isError: true,
//   content: [{ type: "text", text: JSON.stringify({ code, message }) }]
// });

// ============================================================
// NEW HEADER
// ============================================================
import { z } from "zod";
import cds from "@sap/cds";
import { search } from "./lib/rag.js";

const { SELECT } = cds.ql;

const ok = (data) => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
});

const fail = (code, message) => ({
  isError: true,
  content: [{ type: "text", text: JSON.stringify({ code, message }) }]
});

// OLD: read from the CAP app over HTTP
// async function capGet(path) {
//   const res = await fetch(`${CAP}/${path}`);
//   if (!res.ok) throw new Error(`CAP service returned HTTP ${res.status}`);
//   return (await res.json()).value || [];
// }

// OLD: RAG search that ran inside the CAP app, over its own entities
// async function capSearch(question, topK, scope) {
//   const q = encodeURIComponent(question.replace(/'/g, "''"));
//   const res = await fetch(`${CAP}/search(question='${q}',topK=${topK},scope='${scope}')`);
//   if (!res.ok) throw new Error(`CAP search returned HTTP ${res.status}`);
//   return (await res.json()).value || [];
// }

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
        // OLD: const results = (await capSearch(question, topK, "PolicySections"))
        // NEW: search now runs inside this MCP server (srv/lib/rag.js)
        const results = (await search(question, topK, "PolicySections"))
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
        // OLD: const hits = await capSearch(`${type} leave allowance and notice period`, 5, "PolicySections");
        // NEW: search now runs inside this MCP server
        const hits = await search(`${type} leave allowance and notice period`, 5, "PolicySections");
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

  // 3. GET HOLIDAYS (exact date lookup, now in the MCP server's own database)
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
        // OLD: read from the CAP app over OData
        // const loc = location.replace(/'/g, "''");
        // const filter = encodeURIComponent(`date ge ${from} and date le ${to} and location eq '${loc}'`);
        // const rows = await capGet(`Holidays?$filter=${filter}&$orderby=date`);

        // NEW: read from this MCP server's own database
        const { Holidays } = cds.entities("hr.helpdesk");
        const rows = await cds.db.run(
          SELECT.from(Holidays)
            .where({ date: { ">=": from } })
            .and({ date: { "<=": to } })
            .and({ location })
            .orderBy("date")
        );
        return ok(rows);
      } catch (err) {
        console.error("[get_holidays]", err);
        return fail("CAP_UNAVAILABLE", err.message);
      }
    }
  );

  // 4. GET ONBOARDING CHECKLIST (exact lookup by role, now in the MCP server's own database)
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
        // OLD: read from the CAP app over OData
        // const r = role.trim().toLowerCase().replace(/'/g, "''");
        // const filter = encodeURIComponent(`role_ID eq '${r}'`);
        // const rows = await capGet(`OnboardingSteps?$filter=${filter}&$orderby=step`);

        // NEW: read from this MCP server's own database
        const { OnboardingSteps } = cds.entities("hr.helpdesk");
        const rows = await cds.db.run(
          SELECT.from(OnboardingSteps)
            .where({ role_ID: role.trim().toLowerCase() })
            .orderBy("step")
        );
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