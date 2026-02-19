import connectToDatabase from "@/lib/mongodb";
import ExpenseCategory from "@/models/expenseCategory";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, createExpenseCategorySchema } from "@/lib/validation";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";

export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const body = await req.json();

    const validation = validateBody(createExpenseCategorySchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const category = await ExpenseCategory.create(validation.data!);
    return createdResponse(category, "Category created");
  } catch (error) {
    return handleApiError(error);
  }
});

export const GET = withAdminAuth(async () => {
  try {
    await connectToDatabase();
    const categories = await ExpenseCategory.find({ isActive: true }).sort({ name: 1 });
    return successResponse(categories);
  } catch (error) {
    return handleApiError(error);
  }
});
