# A bounded document review

workflow in src/lib/agent.ts creates a persisted run. Its step helper records elapsed milliseconds and tool observations. First, search retrieves evidence for the goal. Second, structured asks Gemini for a summary, up to six actions and a ticket decision. Third, if needed, callTool receives that observation and may only prepare a ticket. Otherwise the run finishes immediately.

Workflows presents the summary, recommendations and ticket status from saved steps. A pending proposal can outlive the HTTP request. Approval resumes the state transition without an open worker. Failed validation or missing evidence stops processing. A hard runtime kill can leave an incomplete run. There is no automatic retry. Each review allows three recorded steps, two generation calls of at most 1,400 output tokens each and one retrieval embedding. The request signal expires after 100 seconds.

An autonomous planner might discover different paths but would require additional budgets, tools and escalation controls. This narrow branching design makes costs and authority easier to explain. Tool results are visible. Private reasoning is never requested.
