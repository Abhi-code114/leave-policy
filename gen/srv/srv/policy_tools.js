const { z } = require("zod");

const CAP = process.env.CAP_URL || "http://localhost:4004/odata/v4/helpdesk";

// Words to ignore when matching a question (logic, not data)
const STOP = [
  "the","and","for","are","how","many","much","what","when","where","who","why",
  "which","does","did","can","could","should","would","get","got","have","has",
  "had","any","you","your","our","about","with","from","that","this","there",
  "their","they","per","do","i","details","detail","tell","please"
];

// Not in the CAP model yet, so these stay here for now
const LEAVE_RULES = {
  annual:    { leaveType: "annual",    allowance: "18 days per year", noticeWorkingDays: 2,    notes: "Planned leave needs 2 working days notice", source: "Leave Policy, 4.1" },
  maternity: { leaveType: "maternity", allowance: "26 weeks",         noticeWorkingDays: null, notes: "Apply to HR at least 8 weeks before the expected date", source: "Leave Policy, 4.2" },
  sick:      { leaveType: "sick",      allowance: "12 days per year", noticeWorkingDays: null, notes: "Medical certificate needed after 3 continuous days", source: "Leave Policy, 4.3" }
};
const STEPS = [
  { step: 1, title: "Submit documents", description: "Upload ID proof and education certificates to HR" },
  { step: 2, title: "Laptop and access", description: "Collect laptop and get email and system access" },
  { step: 3, title: "HR orientation", description: "Attend the HR orientation meeting" },
  { step: 4, title: "Meet your team", description: "Intro meeting with your manager and team" }
];
const CHECKLIST = { developer: STEPS, tester: STEPS, hr: STEPS, manager: STEPS };

const ok = (data) => ({ content: [{ type: "text", text: JSON.stringify(data) }] });
const fail = (code, message) => ({ isError: true, content: [{ type: "text", text: JSON.stringify({ code, message }) }] });

// Read rows from the CAP service
async function capGet(path) {
  const res = await fetch(`${CAP}/${path}`);
  if (!res.ok) throw new Error(`CAP ${path} returned HTTP ${res.status}`);
  const body = await res.json();
  return body.value;
}

function registerPolicyTools(server) {

  server.tool(
    "search_policy",
    "Search HR policy sections that match a question. Returns the best matching sections with policy name and section number.",
    {
      question: z.string().describe("The employee's question, 10 to 1000 characters"),
      topK: z.number().optional().describe("How many results to return, 1 to 5, default 3")
    },
    async ({ question, topK = 3 }) => {
      if (question.length < 10 || question.length > 1000) {
        return fail("INVALID_INPUT", "question must be 10 to 1000 characters");
      }
      if (!Number.isInteger(topK) || topK < 1 || topK > 5) {
        return fail("INVALID_INPUT", "topK must be a whole number from 1 to 5");
      }

      try {
        const [sections, policies] = await Promise.all([
          capGet("PolicySections"),
          capGet("Policies")
        ]);
        console.log(`[search_policy] CAP returned ${sections.length} sections, ${policies.length} policies`);

        const nameById = Object.fromEntries(
          policies.map(p => [p.ID, p.name || p.title || p.policyName])
        );

        const words = question.toLowerCase().split(/\W+/)
          .filter(w => w.length > 2 && !STOP.includes(w));

        const results = sections
          .map(s => {
            const haystack = `${s.heading} ${s.content}`.toLowerCase();
            const hits = words.filter(w => haystack.includes(w)).length;
            return {
              policy: nameById[s.policy_ID],
              sectionNo: s.sectionNo,
              heading: s.heading,
              text: s.content,
              score: words.length ? Number((hits / words.length).toFixed(2)) : 0
            };
          })
          .filter(s => s.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, topK);

        if (results.length === 0) return fail("NO_RESULT", "No policy passage found");
        return ok(results);
      } catch (err) {
        console.error("[search_policy]", err);
        return fail("CAP_UNAVAILABLE", err.message);
      }
    }
  );

  server.tool(
    "get_leave_rules",
    "Get the rules for a leave type: allowance and notice period",
    { leaveType: z.string().describe("annual, sick or maternity") },
    async ({ leaveType }) => {
      const rule = LEAVE_RULES[leaveType.toLowerCase()];
      if (!rule) return fail("INVALID_INPUT", `Unknown leave type: ${leaveType}`);
      return ok(rule);
    }
  );

  server.tool(
    "get_holidays",
    "Get company holidays between two dates for a location (range up to 366 days)",
    {
      from: z.string().describe("Start date, YYYY-MM-DD"),
      to: z.string().describe("End date, YYYY-MM-DD"),
      location: z.string().default("India").describe("Office location")
    },
    async ({ from, to }) => {
      const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d));
      if (!isDate(from) || !isDate(to)) {
        return fail("INVALID_INPUT", "from and to must be dates like 2026-12-25");
      }
      const days = (new Date(to) - new Date(from)) / 86400000;
      if (days < 0) return fail("INVALID_RANGE", "from must not be after to");
      if (days > 366) return fail("INVALID_RANGE", "Range must be 366 days or less");

      try {
        const filter = encodeURIComponent(`date ge ${from} and date le ${to}`);
        const rows = await capGet(`Holidays?$filter=${filter}&$orderby=date`);
        return ok(rows);
      } catch (err) {
        console.error("[get_holidays]", err);
        return fail("CAP_UNAVAILABLE", err.message);
      }
    }
  );

  server.tool(
    "get_onboarding_checklist",
    "Get the onboarding steps for a new joiner role",
    { role: z.string().describe("Job role, like developer, tester, hr or manager") },
    async ({ role }) => {
      const steps = CHECKLIST[role.trim().toLowerCase()];
      if (!steps) return fail("NOT_FOUND", `Unknown role: ${role}`);
      return ok(steps);
    }
  );
}

module.exports = { registerPolicyTools };