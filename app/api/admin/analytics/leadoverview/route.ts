import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import { withAdminAuth } from "@/lib/auth-middleware";
import { successResponse, handleApiError } from "@/lib/api-response";

export const GET = withAdminAuth(async () => {
  try {
    await connectToDatabase();

    const data = await Lead.aggregate([
      {
        $match: { isDeleted: false },
      },
      {
        $group: {
          _id: { $toLower: "$temperature" },
          count: { $sum: 1 },
        },
      },
    ]);

    const result: { hot: number; warm: number; cold: number } = { hot: 0, warm: 0, cold: 0 };
    data.forEach((d: { _id: "hot" | "warm" | "cold"; count: number }) => {
      if (d._id in result as any) {
        (result as any)[d._id] = d.count;
      }
    });

    return successResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
});
