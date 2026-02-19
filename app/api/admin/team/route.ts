import bcrypt from "bcryptjs";
import connectToDatabase from "@/lib/mongodb";
import SalesPerson from "@/models/sales";
import Lead from "@/models/lead";
import LeadStage from "@/models/leadstage";
import { Types } from "mongoose";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, validateQuery, createSalesPersonSchema, paginationSchema } from "@/lib/validation";
import {
  successResponse,
  createdResponse,
  paginatedResponse,
  badRequestResponse,
  conflictResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * POST /api/admin/team
 * Create a new team member (sales person)
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createSalesPersonSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { name, phone, email, password, role, salary, department, joinedAt } = validation.data!;

    // Check for duplicates
    const existingUser = await SalesPerson.findOne({
      $or: [{ phone }, ...(email ? [{ email }] : [])],
    });

    if (existingUser) {
      if (existingUser.phone === phone) {
        return conflictResponse("Phone number already exists");
      }
      if (email && existingUser.email === email) {
        return conflictResponse("Email already exists");
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create sales person
    const salesPerson = await SalesPerson.create({
      name,
      phone,
      email,
      password: hashedPassword,
      role,
      salary,
      department,
      joinedAt,
      isActive: true,
    });

    // Remove password from response
    const response = salesPerson.toObject();
    delete (response as any).password;
    delete (response as any).refreshToken;

    return createdResponse(response, "Team member created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/team
 * List all team members
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);

    // Validate query params
    const validation = validateQuery(paginationSchema, searchParams);
    if (!validation.success) {
      return badRequestResponse("Invalid query parameters", validation.errors);
    }

    const {
      page = 1,
      limit = 20,
      search,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = validation.data!;

    // Get additional filter params
    const role = searchParams.get("role");
    const isActive = searchParams.get("isActive");

    // Build query
    const query: any = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    if (role && ["admin", "sales"].includes(role)) {
      query.role = role;
    }

    if (isActive !== null) {
      query.isActive = isActive === "true";
    }

    // Find the "Deal Closed" stage ID
    const dealClosedStage = await LeadStage.findOne({ name: /deal closed/i }).select("_id");
    const dealClosedStageId = dealClosedStage?._id;

    // Execute query with aggregation to get lead counts
    const [members, total] = await Promise.all([
      SalesPerson.aggregate([
        { $match: query },
        { $sort: { [sortBy]: sortOrder === "asc" ? 1 : -1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        {
          $lookup: {
            from: "leads",
            let: { memberId: "$_id" },
            pipeline: [
              { 
                $match: { 
                  $expr: { $eq: ["$assignedTo", "$$memberId"] },
                  isDeleted: false 
                } 
              }
            ],
            as: "userLeads"
          }
        },
        {
          $addFields: {
            totalLeads: { $size: "$userLeads" },
            activeLeads: {
              $size: {
                $filter: {
                  input: "$userLeads",
                  as: "lead",
                  cond: dealClosedStageId 
                    ? { $eq: ["$$lead.stage", dealClosedStageId] }
                    : { $eq: ["$$lead.isWon", true] }
                }
              }
            }
          }
        },
        {
          $project: {
            password: 0,
            refreshToken: 0,
            userLeads: 0
          }
        }
      ]),
      SalesPerson.countDocuments(query),
    ]);

    return paginatedResponse(members, { total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
});
