const { z } = require("zod");

// MOCK DATA. Real tools replace this on Mon 7 Dec.
const SECTIONS = [
  { policy: "Leave Policy", sectionNo: "4.1", heading: "Annual leave", text: "Every employee gets 18 days of annual leave per year. Planned leave needs at least 2 working days notice." },
  { policy: "Leave Policy", sectionNo: "4.2", heading: "Maternity leave", text: "A female employee is entitled to 26 weeks of paid maternity leave. Apply to HR at least 8 weeks before the expected date." },
  { policy: "Leave Policy", sectionNo: "4.3", heading: "Sick leave", text: "Every employee gets 12 days of paid sick leave per year. A medical certificate is needed after 3 continuous days." },
  { policy: "Notice and Resignation Policy", sectionNo: "2.1", heading: "Notice period", text: "The notice period for confirmed employees is 60 days. Employees on probation have a notice period of 30 days." },
  { policy: "Notice and Resignation Policy", sectionNo: "2.2", heading: "Resignation process", text: "Send the resignation in writing to your manager and HR. HR confirms the last working day within 3 working days." },
  { policy: "Work From Home Policy", sectionNo: "3.1", heading: "Eligibility", text: "Employees who have completed probation can work from home up to 2 days per week." },
  { policy: "Work From Home Policy", sectionNo: "3.2", heading: "Approval", text: "Work from home must be approved by the reporting manager at least 1 day in advance." }
];

const HOLIDAYS = [
  { date: "2026-12-25", name: "Christmas", location: "India" },
  { date: "2027-01-01", name: "New Year's Day", location: "India" },
  { date: "2027-01-14", name: "Sankranti", location: "India" },
  { date: "2027-01-26", name: "Republic Day", location: "India" }
];

const LEAVE_RULES = {
  annual:    { leaveType: "annual",    allowance: "18 days per year", noticeWorkingDays: 2,    notes: "Planned leave needs 2 working days notice", source: "Leave Policy, 4.1" },
  maternity: { leaveType: "maternity", allowance: "26 weeks",         noticeWorkingDays: null, notes: "Apply to HR at least 8 weeks before the expected date", source: "Leave Policy, 4.2" },
  sick:      { leaveType: "sick",      allowance: "12 days per year", noticeWorkingDays: null, notes: "Medical certificate needed after 3 continuous days", source: "Leave Policy, 4.3" }
};

const CHECKLIST = [
  { step: 1, title: "Submit documents", description: "Upload ID proof and education certificates to HR" },
  { step: 2, title: "Laptop and access", description: "Collect laptop and get email and system access" },
  { step: 3, title: "HR orientation", description: "Attend the HR orientation meeting" },
  { step: 4, title: "Meet your team", description: "Intro meeting with your manager and team" }
];

const ok = (data) => ({ content: [{ type: "text", text: JSON.stringify(data) }] });
const fail = (code, message) => ({ isError: true, content: [{ type: "text", text: JSON.stringify({ code, message }) }] });

function registerPolicyTools(server) {

  server.tool(
    "search_policy",
    "Search HR policy sections that match a question. Returns the best matching sections with policy name and section number.",
    {
      query: z.string().describe("The employee's question or search words"),
      topK: z.number().optional().describe("How many results to return, default 3")
    },
    async ({ query, topK = 3 }) => {
      // MOCK: simple word matching. The real tool uses meaning search (embeddings).
      const words = query.toLowerCase().split(/\W+/).filter(w => w.length > 2);
      if (words.length === 0) 
        return fail("INVALID_INPUT", "Query is too short");

      const results = SECTIONS 
        .map(s => {
          const haystack = `${s.heading} ${s.text}`.toLowerCase();
          const hits = words.filter(w => haystack.includes(w)).length;
          return { ...s, score: Number((hits / words.length).toFixed(2)) };
        })
        .filter(s => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);

      return ok(results); // empty list means "no policy covers this"
    }
  );

  server.tool(
    "get_leave_rules",
    "Get the rules for a leave type: allowance and notice period",
    {
      leaveType: z.string().describe("annual, sick or maternity")
    },
    async ({ leaveType }) => {
      const rule = LEAVE_RULES[leaveType.toLowerCase()];
      if (!rule) return fail("LEAVE_TYPE_NOT_FOUND", `Unknown leave type: ${leaveType}`);
      return ok(rule);
    }
  );

  server.tool(
    "get_holidays",
    "Get the list of company holidays for a location and year",
    {
      location: z.string().default("India").describe("Office location"),
      year: z.number().optional().describe("Year, like 2026")
    },
    async ({ location, year }) => {
      const holidays = HOLIDAYS.filter(h =>
        h.location === location && (!year || h.date.startsWith(String(year))));
      return ok(holidays);
    }
  );

  server.tool(
    "get_onboarding_checklist",
    "Get the onboarding steps for a new joiner",
    {
      role: z.string().optional().describe("Job role, optional")
    },
    async () => ok(CHECKLIST)
  );
}

module.exports = { registerPolicyTools };