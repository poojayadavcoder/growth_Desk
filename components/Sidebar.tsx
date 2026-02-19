"use client";
import Link from "next/link";
import { Users, UserPlus, LogOut } from "lucide-react";

export default function Sidebar() {
  return (
    <aside className="w-64 bg-white shadow-lg h-screen fixed top-0 left-0 p-6">
      <h1 className="text-2xl font-bold mb-10">CRM Admin</h1>

      <nav className="flex flex-col gap-4">
        <Link
          href="/users"
          className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100"
        >
          <Users size={20} /> All Users
        </Link>
        <Link
          href="/users/add"
          className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100"
        >
          <UserPlus size={20} /> Add User
        </Link>
        <Link
          href="/login"
          className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100 mt-10 text-red-600"
        >
          <LogOut size={20} /> Logout
        </Link>
      </nav>
    </aside>
  );
}
