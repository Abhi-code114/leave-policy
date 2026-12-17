// const cds = require("@sap/cds");
// const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
// const {
//     StreamableHTTPServerTransport
// } = require("@modelcontextprotocol/sdk/server/streamableHttp.js");
// const { z } = require("zod");
// const { registerPolicyTools } = require("./policy-tools");

// const app = cds.app;

// const { SELECT } = cds.ql;


// // ==========================================
// // CREATE MCP SERVER
// // ==========================================

// async function createServer() {

//     const server = new McpServer({
//         name: "btp-destination-mcp",
//         version: "1.0.0"
//     });

//     // Connect to CAP database
//     const db = await cds.connect.to("db");
//     //const CAP = "http://localhost:4006/admin";


//     // ==========================================
//     // 1. GET CHAT
//     // ==========================================

//     server.registerTool(
//         "getChat",
//         {
//             description: "Get Chat summary, date time, etc info from the sender based on name",
//             inputSchema: {
//                 name: z.string().describe("Sender name")
//             }
//         },
//         async ({ name }) => {

//             try {
//                 if (!name) {
//                     return {
//                         content: [{
//                             type: "text",
//                             text: "Provide name."
//                         }]
//                     };
//                 }

//                 return {
//                     content: [{
//                         type: "text",
//                         text: `Hi ${name} from mcp`
//                     }]
//                 };

//             } catch (error) {
//                 return {
//                     isError: true,
//                     content: [{
//                         type: "text",
//                         text: error.message
//                     }]
//                 };
//             }
//         }
//     );


//     // ==========================================
//     // 2. GET EMPLOYEE
//     // ==========================================

//     server.registerTool(
//         "get_employee",
//         {
//             description: "Get employee details from the CAP application based on employee ID",
//             inputSchema: {
//                 employeeId: z.string().describe("Employee ID")
//             }
//         },
//         async ({ employeeId }) => {
//             try {
//                 const response = await fetch(
//                     `Employees?$filter=employeeId eq '${employeeId}'`
//                 );

//                 if (!response.ok) {
//                     throw new Error(`CAP API error: ${response.status}`);
//                 }

//                 const result = await response.json();

//                 const employee = result.value?.[0];

//                 if (!employee) {
//                     return {
//                         content: [{
//                             type: "text",
//                             text: "Employee not found."
//                         }]
//                     };
//                 }

//                 return {
//                     content: [{
//                         type: "text",
//                         text: JSON.stringify(employee, null, 2)
//                     }]
//                 };

//             } catch (error) {
//                 return {
//                     isError: true,
//                     content: [{
//                         type: "text",
//                         text: error.message
//                     }]
//                 };
//             }
//         }
//     );


//     // ==========================================
//     // 3. SEARCH EMPLOYEES
//     // ==========================================


//     server.registerTool(
//         "search_employees",
//         {
//             description: "Search employees from the CAP application based on employee name",
//             inputSchema: {
//                 searchText: z.string().describe("Employee name to search")
//             }
//         },
//         async ({ searchText }) => {

//             try {
//                 const response = await fetch(
//                     `${CAP}/Employees?$filter=employeeName eq '${searchText}'`
//                 );

//                 const employees = await response.json();

//                 if (!response.ok) {
//                     throw new Error(`CAP API error: ${response.status}`);
//                 }

//                 if (!employees.value || employees.value.length === 0) {
//                     return {
//                         content: [{
//                             type: "text",
//                             text: "Employee not found."
//                         }]
//                     };
//                 }

//                 return {
//                     content: [{
//                         type: "text",
//                         text: JSON.stringify(employees.value, null, 2)
//                     }]
//                 };

//             } catch (error) {
//                 return {
//                     isError: true,
//                     content: [{
//                         type: "text",
//                         text: error.message
//                     }]
//                 };
//             }
//         }
//     );





//     //Get Teamleads


//     server.registerTool(
//         "get_team_lead",
//         {
//             description: "Get Team Lead details using Team Lead ID",
//             inputSchema: {
//                 teamLeadId: z.string().describe("Team Lead ID")
//             }
//         },
//         async ({ teamLeadId }) => {
//             try {
//                 const response = await fetch(
//                     `${CAP}/TeamLeads?$filter=teamLeadId eq '${teamLeadId}'`
//                 );

//                 const responseText = await response.text();

//                 if (!response.ok) {
//                     throw new Error(
//                         `CAP Error ${response.status}: ${responseText}`
//                     );
//                 }

//                 const result = JSON.parse(responseText);

//                 const teamLead = result.value?.[0];

//                 if (!teamLead) {
//                     return {
//                         content: [{
//                             type: "text",
//                             text: `No Team Lead found for ID: ${teamLeadId}\nCAP Response: ${responseText}`
//                         }]
//                     };
//                 }

//                 return {
//                     content: [{
//                         type: "text",
//                         text: JSON.stringify(teamLead, null, 2)
//                     }]
//                 };

//             } catch (error) {
//                 return {
//                     isError: true,
//                     content: [{
//                         type: "text",
//                         text: error.message
//                     }]
//                 };
//             }
//         }
//     );



//     // ==========================================
//     // 5. GET CLIENT CONTACTS
//     // ==========================================

//     // 

//     server.registerTool(
//         "get_client_contacts",
//         {
//             description: "Get client contact details from the CAP application based on client ID",
//             inputSchema: {
//                 clientId: z.string().describe("Client ID")
//             }
//         },
//         async ({ clientId }) => {

//             try {

//                 const response = await fetch(
//                     `${CAP}/Clients?$filter=clientId eq '${clientId}'`
//                 );

//                 if (!response.ok) {
//                     throw new Error(`CAP API error: ${response.status}`);
//                 }

//                 const result = await response.json();

//                 const contacts = result.value || [];

//                 if (contacts.length === 0) {
//                     return {
//                         content: [{
//                             type: "text",
//                             text: "No client contacts found."
//                         }]
//                     };
//                 }

//                 return {
//                     content: [{
//                         type: "text",
//                         text: JSON.stringify(contacts, null, 2)
//                     }]
//                 };

//             } catch (error) {

//                 return {
//                     isError: true,
//                     content: [{
//                         type: "text",
//                         text: error.message
//                     }]
//                 };
//             }
//         }
//     );




//     //==========================================
//     //6. GET LEAVE BALANCE
//     //==========================================

//     // server.registerTool(
//     //     "get_leave_balance",
//     //     {
//     //         description: "Get employee leave balance based on employee ID and optional leave type",
//     //         inputSchema: {
//     //             employeeId: z.string().describe("Employee ID"),
//     //             leaveType: z.string().optional().describe(
//     //                 "Leave type such as Annual Leave or Sick Leave"
//     //             )
//     //         }
//     //     },
//     //     async ({ EmployeeId, leaveType }) => {

//     //         console.log("Employee ID:", EmployeeId);
//     //         console.log("Leave Type:", leaveType);

//     //         try {

//     //             // 1. Build filter
//     //             let filter = `EmployeeId eq '${EmployeeId}' and IsActiveEntity eq true`;

//     //             if (leaveType) {
//     //                 filter += ` and LeaveType eq '${leaveType}'`;
//     //             }
//     //             const username = 'EMP001';
//     //             const password = '123';
//     //             let url = `${CAP}/leaveRequest?$filter=${encodeURIComponent(filter)}`
//     //             //let url = `${CAP}/leaveRequest?$filter=EmployeeId eq '${EmployeeId}' and LeaveType eq '${leaveType}'`;
//     //             console.log(url)
//     //             const credentials = Buffer.from(`${username}:${password}`).toString('base64');

//     //             // 2. Fetch CAP data
//     //             const response = await fetch(
//     //                 url, {
//     //                 headers: {
//     //                     'Authorization': `Basic ${credentials}`
//     //                 }
//     //             }

//     //             );

//     //             // 3. Check response
//     //             if (!response.ok) {
//     //                 throw new Error(`CAP API Error: ${response.status}`);
//     //             }

//     //             // 4. Convert response into JSON
//     //             const data = await response.json();

//     //             // 5. Store records
//     //             const leaveBalance = data.value || [];

//     //             console.log("Leave Balance:", leaveBalance);

//     //             // 6. Check records
//     //             if (leaveBalance.length === 0) {
//     //                 return {
//     //                     content: [{
//     //                         type: "text",
//     //                         text: "No leave balance records found."
//     //                     }]
//     //                 };
//     //             }

//     //             // 7. Return records
//     //             return {
//     //                 content: [{
//     //                     type: "text",
//     //                     text: JSON.stringify(leaveBalance, null, 2)
//     //                 }]
//     //             };

//     //         } catch (error) {

//     //             console.log("Leave Balance Error:", error);

//     //             return {
//     //                 isError: true,
//     //                 content: [{
//     //                     type: "text",
//     //                     text: error.message
//     //                 }]
//     //             };
//     //         }
//     //     }
//     // );





//     server.registerTool(
//         "get_leave_balance",
//         {
//             description: "Get employee leave balance based on employee ID and optional leave type",
//             inputSchema: {
//                 EmployeeId: z.string().describe("Employee ID"),
//                 leaveType: z.string().optional().describe(
//                     "Leave type such as Annual Leave or Sick Leave"
//                 )
//             }
//         },
//         async ({ EmployeeId, leaveType }) => {

//             try {

//                 //let filter = `EmployeeId eq '${EmployeeId}'`;

//                 //if (leaveType) {
//                 // filter += ` and LeaveType eq '${leaveType}'`;


//                 const response = await fetch(
//                     `${CAP}/leaveRequest?$filter=EmployeeId eq '${EmployeeId}'${leaveType ? ` and LeaveType eq '${leaveType}'` : ''}`
//                 );

//                 if (!response.ok) {
//                     throw new Error(`CAP API error: ${response.status}`);
//                 }

//                 const result = await response.json();

//                 const leaveBalance = result.value || [];

//                 if (leaveBalance.length === 0) {
//                     return {
//                         content: [{
//                             type: "text",
//                             text: "No leave balance records found."
//                         }]
//                     };
//                 }

//                 return {
//                     content: [{
//                         type: "text",
//                         text: JSON.stringify(leaveBalance, null, 2)
//                     }]
//                 };

//             } catch (error) {

//                 return {
//                     isError: true,
//                     content: [{
//                         type: "text",
//                         text: error.message
//                     }]
//                 };
//             }
//         }
//     );



//     await registerPolicyTools(server);

//     return server;
// }


// // ==========================================
// // HEALTH CHECK
// // ==========================================

// app.get("/health", (req, res) => {

//     res.json({
//         status: "healthy",
//         service: "BTP MCP HTTP Server",
//         timestamp: new Date().toISOString()
//     });

// });


// // ==========================================
// // ROOT ENDPOINT
// // ==========================================

// app.get("/", (req, res) => {

//     res.json({
//         service: "BTP MCP HTTP Server",
//         status: "running",
//         endpoints: {
//             health: "/health (GET)",
//             mcp: "/mcp (POST)"
//         },
//         message: "POST MCP JSON-RPC requests to /mcp endpoint"
//     });

// });


// // ==========================================
// // MCP ENDPOINT
// // ==========================================

// app.post("/mcp", async (req, res) => {

//     let server;
//     let transport;

//     try {

//         server = await createServer();

//         transport = new StreamableHTTPServerTransport({
//             sessionIdGenerator: undefined
//         });

//         await server.connect(transport);

//         await transport.handleRequest(req, res, req.body);

//         res.on("close", () => {

//             transport.close().catch((error) => {
//                 console.error("Error closing transport:", error);
//             });

//             server.close().catch((error) => {
//                 console.error("Error closing server:", error);
//             });

//         });

//     } catch (error) {

//         console.error("Error handling MCP request:", error);

//         if (!res.headersSent) {
//             res.status(500).json({
//                 jsonrpc: "2.0",
//                 error: {
//                     code: -32603,
//                     message: error.message || "Internal server error"
//                 },
//                 id: null
//             });
//         }

//         if (transport) {
//             await transport.close().catch(console.error);
//         }

//         if (server) {
//             await server.close().catch(console.error);
//         }
//     }

// });


// // ==========================================
// // HANDLE GET REQUEST
// // ==========================================

// app.get("/mcp", (req, res) => {

//     res.status(405).json({
//         jsonrpc: "2.0",
//         error: {
//             code: -32000,
//             message: "Method not allowed."
//         },
//         id: null
//     });

// });


// // ==========================================
// // HANDLE DELETE REQUEST
// // ==========================================

// app.delete("/mcp", (req, res) => {

//     res.status(405).json({
//         jsonrpc: "2.0",
//         error: {
//             code: -32000,
//             message: "Method not allowed."
//         },
//         id: null
//     });

// });



const cds = require("@sap/cds");
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const {
    StreamableHTTPServerTransport
} = require("@modelcontextprotocol/sdk/server/streamableHttp.js");
const { z } = require("zod");
const { registerPolicyTools } = require("./policy-tools");

const app = cds.app;
const { SELECT } = cds.ql;

// ==========================================
// CREATE MCP SERVER
// ==========================================

async function createServer() {

    const server = new McpServer({
        name: "btp-destination-mcp",
        version: "1.0.0"
    });

    // Connect directly to CAP database
    const db = await cds.connect.to("db");

    // Get entities from AdminService
    const entities = cds.entities("AdminService");

    const Employees = entities.Employees;
    const TeamLeads = entities.TeamLeads;
    const Clients = entities.Clients;
    const LeaveRequest = entities.leaveRequest;

    // Check entity availability
    function checkEntity(entity, entityName) {
        if (!entity) {
            throw new Error(
                `${entityName} entity not found in AdminService. Check your CDS entity name.`
            );
        }
    }

    // Common error response
    function errorResponse(error) {
        console.error("MCP Tool Error:", error);

        return {
            isError: true,
            content: [{
                type: "text",
                text: error.message || "Something went wrong."
            }]
        };
    }

    // ==========================================
    // 1. GET CHAT
    // ==========================================

    server.registerTool(
        "getChat",
        {
            description: "Get Chat summary, date time, etc info from the sender based on name",
            inputSchema: {
                name: z.string().describe("Sender name")
            }
        },
        async ({ name }) => {
            try {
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

            } catch (error) {
                return errorResponse(error);
            }
        }
    );

    // ==========================================
    // 2. GET EMPLOYEE
    // ==========================================

    server.registerTool(
        "get_employee",
        {
            description: "Get employee details based on employee ID",
            inputSchema: {
                employeeId: z.string().describe("Employee ID")
            }
        },
        async ({ employeeId }) => {
            try {
                checkEntity(Employees, "Employees");

                const employee = await db.run(
                    SELECT.one
                        .from(Employees)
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
                return errorResponse(error);
            }
        }
    );

    // ==========================================
    // 3. SEARCH EMPLOYEES
    // ==========================================

    server.registerTool(
        "search_employees",
        {
            description: "Search employees based on employee name",
            inputSchema: {
                searchText: z.string().describe("Employee name to search")
            }
        },
        async ({ searchText }) => {
            try {
                checkEntity(Employees, "Employees");

                const employees = await db.run(
                    SELECT.from(Employees)
                        .where({ employeeName: searchText })
                );

                if (!employees || employees.length === 0) {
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
                        text: JSON.stringify(employees, null, 2)
                    }]
                };

            } catch (error) {
                return errorResponse(error);
            }
        }
    );

    // ==========================================
    // 4. GET TEAM LEAD
    // ==========================================

    server.registerTool(
        "get_team_lead",
        {
            description: "Get Team Lead details using Team Lead ID",
            inputSchema: {
                teamLeadId: z.string().describe("Team Lead ID")
            }
        },
        async ({ teamLeadId }) => {
            try {
                checkEntity(TeamLeads, "TeamLeads");

                const teamLead = await db.run(
                    SELECT.one
                        .from(TeamLeads)
                        .where({ teamLeadId })
                );

                if (!teamLead) {
                    return {
                        content: [{
                            type: "text",
                            text: `No Team Lead found for ID: ${teamLeadId}`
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
                return errorResponse(error);
            }
        }
    );

    // ==========================================
    // 5. GET CLIENT CONTACTS
    // ==========================================

    server.registerTool(
        "get_client_contacts",
        {
            description: "Get client contact details based on client ID",
            inputSchema: {
                clientId: z.string().describe("Client ID")
            }
        },
        async ({ clientId }) => {
            try {
                checkEntity(Clients, "Clients");

                const contacts = await db.run(
                    SELECT.from(Clients)
                        .where({ clientId })
                );

                if (!contacts || contacts.length === 0) {
                    return {
                        content: [{
                            type: "text",
                            text: "No client contacts found."
                        }]
                    };
                }

                return {
                    content: [{
                        type: "text",
                        text: JSON.stringify(contacts, null, 2)
                    }]
                };

            } catch (error) {
                return errorResponse(error);
            }
        }
    );

    // ==========================================
    // 6. GET LEAVE BALANCE
    // ==========================================

    server.registerTool(
        "get_leave_balance",
        {
            description: "Get employee leave balance based on employee ID and optional leave type",
            inputSchema: {
                EmployeeId: z.string().describe("Employee ID"),

                leaveType: z.string().optional().describe(
                    "Leave type such as Annual Leave or Sick Leave"
                )
            }
        },
        async ({ EmployeeId, leaveType }) => {
            try {
                checkEntity(LeaveRequest, "leaveRequest");

                // Build database filter
                const where = {
                    EmployeeId: EmployeeId
                };

                if (leaveType) {
                    where.LeaveType = leaveType;
                }

                // Read directly from CAP database
                const leaveBalance = await db.run(
                    SELECT.from(LeaveRequest).where(where)
                );

                if (!leaveBalance || leaveBalance.length === 0) {
                    return {
                        content: [{
                            type: "text",
                            text: "No leave balance records found."
                        }]
                    };
                }

                return {
                    content: [{
                        type: "text",
                        text: JSON.stringify(leaveBalance, null, 2)
                    }]
                };

            } catch (error) {
                return errorResponse(error);
            }
        }
    );

    // ==========================================
    // REGISTER POLICY TOOLS
    // ==========================================

    await registerPolicyTools(server);

    return server;
}

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/health", (req, res) => {
    res.json({
        status: "healthy",
        service: "BTP MCP HTTP Server",
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// ROOT ENDPOINT
// ==========================================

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

// ==========================================
// MCP ENDPOINT
// ==========================================

app.post("/mcp", async (req, res) => {

    let server;
    let transport;

    try {
        server = await createServer();

        transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: undefined
        });

        await server.connect(transport);

        await transport.handleRequest(req, res, req.body);

        res.on("close", () => {

            transport.close().catch((error) => {
                console.error("Error closing transport:", error);
            });

            server.close().catch((error) => {
                console.error("Error closing server:", error);
            });

        });

    } catch (error) {

        console.error("Error handling MCP request:", error);

        if (!res.headersSent) {
            res.status(500).json({
                jsonrpc: "2.0",
                error: {
                    code: -32603,
                    message: error.message || "Internal server error"
                },
                id: null
            });
        }

        if (transport) {
            await transport.close().catch(console.error);
        }

        if (server) {
            await server.close().catch(console.error);
        }
    }
});

// ==========================================
// HANDLE GET REQUEST
// ==========================================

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

// ==========================================
// HANDLE DELETE REQUEST
// ==========================================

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
