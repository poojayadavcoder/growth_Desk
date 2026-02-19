"use client";
import axios from "axios";
import { useState } from "react";

export default function AddUser() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    role: "sales",
  });

  const [message, setMessage] = useState("");

  function updateField(key: string, value: string) {
    setForm({ ...form, [key]: value });
  }

  async function handleSubmit(e: any) {
    e.preventDefault();
    try {
      const res = await axios.post("/api/users/add", form);
      setMessage("User added successfully!");
    } catch (error: any) {
      setMessage(error.response?.data?.error || "Something went wrong");
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Add Sales Person</h1>

      <form
        className="grid grid-cols-2 gap-4 bg-white p-6 rounded-lg shadow-md"
        onSubmit={handleSubmit}
      >
        <input
          className="p-3 border rounded"
          placeholder="Name"
          onChange={(e) => updateField("name", e.target.value)}
        />

        <input
          className="p-3 border rounded"
          placeholder="Phone"
          onChange={(e) => updateField("phone", e.target.value)}
        />

        <input
          className="p-3 border rounded"
          placeholder="Email"
          onChange={(e) => updateField("email", e.target.value)}
        />

        <input
          type="password"
          className="p-3 border rounded"
          placeholder="Password"
          onChange={(e) => updateField("password", e.target.value)}
        />

        <select
          className="p-3 border rounded"
          onChange={(e) => updateField("role", e.target.value)}
        >
          <option value="sales">Sales</option>
          <option value="admin">Admin</option>
        </select>

        <button className="col-span-2 bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700">
          Add User
        </button>
      </form>

      {message && <p className="mt-4 text-green-600">{message}</p>}
    </div>
  );
}
