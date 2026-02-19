import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectToDB } from "./lib/utils";
import SalesPerson from "@/models/sales";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/admin/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          console.log("Auth attempt for:", credentials?.username);
          if (!credentials?.username || !credentials?.password) {
            console.log("Missing credentials");
            return null;
          }
          
          await connectToDB();
          console.log("DB connected for auth");

          const user = await SalesPerson.findOne({
            $or: [
              { email: credentials.username },
              { phone: credentials.username }
            ],
            role: "admin",
            isActive: true,
          });

          if (!user) {
            console.log("User not found or not admin:", credentials.username);
            return null;
          }

          const isPasswordCorrect = await bcrypt.compare(
            credentials.password,
            user.password
          );

          if (!isPasswordCorrect) {
            console.log("Invalid password for:", credentials.username);
            return null;
          }

          // Generate custom JWT for hybrid compatibility
          const { generateAccessToken } = await import("@/lib/jwt");
          const accessToken = generateAccessToken({
            userId: user._id.toString(),
            role: user.role,
          });

          console.log("Auth successful for:", user.email);
          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            accessToken, // Pass this to the jwt callback
          } as any;
        } catch (error) {
          console.error("AUTH ERROR:", error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.accessToken = (user as any).accessToken;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).accessToken = token.accessToken;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || "any-secret-string-more-than-32-chars-long-1234567890",
};

