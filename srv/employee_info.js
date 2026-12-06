const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StreamableHTTPServerTransport } = require("@modelcontextprotocol/sdk/server/streamableHttp.js");
const { z } = require("zod");
const { registerPolicyTools } = require("./policy_tools");
const app = cds.app;
function createServer() {
    //const db = await cds.connect.to("db");
    const server = new McpServer({
        name: "btp-destination-mcp",
        version: "1.0.0"
    });

    server.tool(
        "getChat",
        "Get Chat summary, date time, etc info from the sender based on name",
        { name: z.string().describe("Sender name") },
        async ({ name }) => {

            if (!name) {
                return {
                    content: [{
                        type: "text",
                        text: "Provide name."
                    }]
                };
            }
           
            return {
                content: [{
                    type: "text",
                    text: `Hi ${name} from mcp`
                }]
            };
        }
    );

    server.tool(
        "get_employee",
        "Get employee details from the CAP application based on employee ID",

        {
            employeeId: z.string().describe("Employee ID")
        },

        async ({ employeeId }) => {
            try {
                const employee = await db.run(
                    SELECT.one
                        .from("Employees")
                        .where({ employeeId })
                );

                if (!employee) {
                    return {
                        content: [{
                            type: "text",
                            text: "Employee not found."
                        }]
                    };
                }

                return {
                    content: [{
                        type: "text",
                        text: JSON.stringify(employee, null, 2)
                    }]
                };

            } catch (error) {
                return {
                    isError: true,
                    content: [{
                        type: "text",
                        text: error.message
                    }]
                };
            }
        }
    );
    server.tool(
        "search_employees",
        "Search employees from the CAP application based on employee name",

        {
            searchText: z.string().describe("Employee name to search")
        },

        async ({ searchText }) => {
            try {
                const db = await cds.connect.to("db");

                const employees = await db.run(
                    SELECT.from("Employees").where({
                        name: { like: `%${searchText}%` }
                    })
                );

                return {
                    content: [{
                        type: "text",
                        text: JSON.stringify(employees, null, 2)
                    }]
                };

            } catch (error) {
                return {
                    isError: true,
                    content: [{
                        type: "text",
                        text: error.message
                    }]
                };
            }
        }
    );

    server.tool(
        "get_team_lead",
        "Get the team lead details based on employee ID",

        {
            employeeId: z.string().describe("Employee ID")
        },

        async ({ employeeId }) => {
            try {
                const db = await cds.connect.to("db");

                const employee = await db.run(
                    SELECT.one
                        .from("Employees")
                        .where({ employeeId })
                );

                if (!employee) {
                    return {
                        content: [{
                            type: "text",
                            text: "Employee not found."
                        }]
                    };
                }

                if (!employee.teamLeadId) {
                    return {
                        content: [{
                            type: "text",
                            text: "Team lead is not assigned."
                        }]
                    };
                }

                const teamLead = await db.run(
                    SELECT.one
                        .from("Employees")
                        .where({
                            employeeId: employee.teamLeadId
                        })
                );

                if (!teamLead) {
                    return {
                        content: [{
                            type: "text",
                            text: "Team lead details not found."
                        }]
                    };
                }

                return {
                    content: [{
                        type: "text",
                        text: JSON.stringify(teamLead, null, 2)
                    }]
                };

            } catch (error) {
                return {
                    isError: true,
                    content: [{
                        type: "text",
                        text: error.message
                    }]
                };
            }
        }
    );
    
    server.tool(
        "get_client_contacts",
        "Get client contact details from the CAP application based on client ID",

        {
            clientId: z.string().describe("Client ID")
        },

        async ({ clientId }) => {
            try {
                const db = await cds.connect.to("db");

                const contacts = await db.run(
                    SELECT.from("ClientContacts")
                        .where({ clientId })
                );

                return {
                    content: [{
                        type: "text",
                        text: JSON.stringify(contacts, null, 2)
                    }]
                };

            } catch (error) {
                return {
                    isError: true,
                    content: [{
                        type: "text",
                        text: error.message
                    }]
                };
            }
        }
    );

    server.tool(
        "get_leave_balance",
        "Get employee leave balance based on employee ID and optional leave type",

        {
            employeeId: z.string().describe("Employee ID"),
            leaveType: z.string().optional().describe("Leave type such as Casual Leave or Sick Leave")
        },

        async ({ employeeId, leaveType }) => {
            try {
                const db = await cds.connect.to("db");

                const where = {
                    employeeId,
                    ...(leaveType ? { leaveType } : {})
                };

                const leaveBalance = await db.run(
                    SELECT.from("LeaveBalances")
                        .where(where)
                );

                return {
                    content: [{
                        type: "text",
                        text: JSON.stringify(leaveBalance, null, 2)
                    }]
                };

            } catch (error) {
                return {
                    isError: true,
                    content: [{
                        type: "text",
                        text: error.message
                    }]
                };
            }
        }   
    );
     registerPolicyTools(server);

    return server;
}

app.get("/health", (req, res) => {
    res.json({
        status: "healthy",
        service: "BTP MCP HTTP Server",
        timestamp: new Date().toISOString()
    });
});

app.get("/", (req, res) => {
    res.json({
        service: "BTP MCP HTTP Server",
        status: "running",
        endpoints: {
            health: "/health (GET)",
            mcp: "/mcp (POST)"
        },
        message: "POST MCP JSON-RPC requests to /mcp endpoint"
    });
});

app.post("/mcp", async (req, res) => {
    const server = createServer();
    const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined
    });

    try {
        await server.connect(transport);
        await transport.handleRequest(req, res, req.body);

        res.on("close", () => {
            transport.close().catch((closeError) => {
                console.error("Error closing transport:", closeError);
            });
            server.close().catch((closeError) => {
                console.error("Error closing server:", closeError);
            });
        });
    } catch (error) {
        console.error("Error handling MCP request:", error);

        if (!res.headersSent) {
            res.status(500).json({
                jsonrpc: "2.0",
                error: {
                    code: -32603,
                    message: error.message || "Internal error"
                },
                id: null
            });
        }
    }
});

app.get("/mcp", (req, res) => {
    res.status(405).json({
        jsonrpc: "2.0",
        error: {
            code: -32000,
            message: "Method not allowed."
        },
        id: null
    });
});

app.delete("/mcp", (req, res) => {
    res.status(405).json({
        jsonrpc: "2.0",
        error: {
            code: -32000,
            message: "Method not allowed."
        },
        id: null
    });
});