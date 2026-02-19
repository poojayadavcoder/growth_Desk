export const swaggerSpec = {
  openapi: "3.0.0",
  info: {
    title: "Admin Sales Admin API",
    description: "Swagger documentation for Sales CRM APIs",
    version: "1.0.0",
  },

  servers: [
    {
      url: "http://localhost:3000",
      description: "Local server",
    },
  ],

  tags: [
    { name: "Auth", description: "Authentication APIs" },
    { name: "Sales", description: "Salesman management" },
    { name: "Dashboard", description: "Dashboard data" },
    { name: "Followups", description: "Followups APIs" },
    { name: "Leads", description: "Lead related APIs" },
  ],

  paths: {
    /* ================= AUTH ================= */

    "/api/login": {
      post: {
        tags: ["Auth"],
        summary: "Salesman login",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["phone", "password"],
                properties: {
                  phone: { type: "string", example: "9999999999" },
                  password: { type: "string", example: "123456" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Login successful" },
          401: { description: "Invalid credentials" },
        },
      },
    },

    /* ================= SALES ================= */

    "/api/sales/{id}": {
      get: {
        tags: ["Sales"],
        summary: "Get salesman by ID",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: { description: "Salesman found" },
          400: { description: "Invalid ID" },
          404: { description: "Not found" },
        },
      },

      put: {
        tags: ["Sales"],
        summary: "Update salesman by ID",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                example: {
                  name: "Rahul Sharma",
                  phone: "9999999999",
                  role: "sales",
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Updated successfully" },
          400: { description: "Invalid ID" },
          404: { description: "Not found" },
        },
      },

      delete: {
        tags: ["Sales"],
        summary: "Delete salesman by ID",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: { description: "Deleted successfully" },
          400: { description: "Invalid ID" },
          404: { description: "Not found" },
        },
      },
    },

    /* ================= DASHBOARD ================= */

    "/api/dashboard": {
      get: {
        tags: ["Dashboard"],
        summary: "Get dashboard data",
        responses: {
          200: { description: "Dashboard stats" },
          401: { description: "Unauthorized" },
        },
      },
    },

    /* ================= FOLLOWUPS ================= */

    "/api/followups/today": {
      get: {
        tags: ["Followups"],
        summary: "Get today's followups",
        responses: {
          200: { description: "List of today's followups" },
          401: { description: "Unauthorized" },
        },
      },
    },

    /* ================= LEADS ================= */

    "/api/leads/{id}/timeline": {
      get: {
        tags: ["Leads"],
        summary: "Get lead interaction timeline",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: { description: "Lead timeline data" },
          400: { description: "Invalid lead ID" },
          404: { description: "Lead not found" },
        },
      },
    },






    "/api/leads": {
  get: {
    tags: ["Leads"],
    summary: "Get all leads",
    responses: {
      200: { description: "List of leads" },
    },
  },
},

"/api/leads/add": {
  post: {
    tags: ["Leads"],
    summary: "Create new lead",
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["name", "phone"],
            properties: {
              name: { type: "string", example: "Rahul Sharma" },
              phone: { type: "string", example: "9999999999" },
              source: { type: "string", example: "ObjectId" },
              initialRemark: { type: "string" },
            },
          },
        },
      },
    },
    responses: {
      201: { description: "Lead created" },
      400: { description: "Duplicate lead" },
    },
  },
},

"/api/leads/{id}": {
  get: {
    tags: ["Leads"],
    summary: "Get lead by ID",
    parameters: [
      {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string" },
      },
    ],
    responses: {
      200: { description: "Lead data" },
      404: { description: "Lead not found" },
    },
  },
},



   "/api/leadinteractions": {
  post: {
    tags: ["Lead Interactions"],
    summary: "Create lead interaction",
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["lead", "type"],
            properties: {
              lead: { type: "string", example: "ObjectId" },
              type: {
                type: "string",
                enum: ["call", "whatsapp", "meeting", "note", "voice-note", "status-change"],
              },
              message: { type: "string" },
              durationSeconds: { type: "number" },
            },
          },
        },
      },
    },
    responses: {
      201: { description: "Interaction created" },
      400: { description: "Validation error" },
    },
  },

  get: {
    tags: ["Lead Interactions"],
    summary: "Get interactions by lead",
    parameters: [
      {
        name: "lead",
        in: "query",
        required: false,
        schema: { type: "string" },
      },
    ],
    responses: {
      200: { description: "Interaction list" },
    },
  },
},


"/api/leadsource": {
  get: {
    tags: ["Lead Source"],
    summary: "Get all lead sources",
    responses: {
      200: { description: "List of lead sources" },
    },
  },

  post: {
    tags: ["Lead Source"],
    summary: "Create lead source",
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["name"],
            properties: {
              name: { type: "string", example: "Facebook Ads" },
            },
          },
        },
      },
    },
    responses: {
      201: { description: "Lead source created" },
    },
  },
},

"/api/leadsource/{id}": {
  put: {
    tags: ["Lead Source"],
    summary: "Update lead source",
    parameters: [
      {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string" },
      },
    ],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            example: {
              name: "Instagram Ads",
            },
          },
        },
      },
    },
    responses: {
      200: { description: "Updated successfully" },
    },
  },

  delete: {
    tags: ["Lead Source"],
    summary: "Delete lead source",
    parameters: [
      {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string" },
      },
    ],
    responses: {
      200: { description: "Deleted successfully" },
    },
  },
},


  },
};
