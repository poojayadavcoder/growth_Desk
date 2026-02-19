// import { headers } from "next/headers";
// import { Types } from "mongoose";

// export function getUserId() {

//   const userId = headers().get("x-user-id");
//   return userId ? new Types.ObjectId(userId) : undefined;
// }
import { headers } from "next/headers";
import { Types } from "mongoose";

export async function getUserId(): Promise<Types.ObjectId | undefined> {
  const headersList = await headers(); // ✅ IMPORTANT
  const userId = headersList.get("x-user-id");

  return userId ? new Types.ObjectId(userId) : undefined;
}
