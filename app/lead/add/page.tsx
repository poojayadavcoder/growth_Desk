/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { useState } from "react";
import axios from "axios";

export default function AddLeadPage() {
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    source: "",
    temperature: "warm",
    statusTag: "",
    initialRemark: "",
    assignedTo: "",
    createdBy: "",
    customFields: "",
  });

  function updateField(key: string, value: any) {
    setForm({ ...form, [key]: value });
  }

  async function handleSubmit(e: any) {
    e.preventDefault();
    try {
      const res = await axios.post("/api/leads/add", form);
      setMessage("Lead Added Successfully 🎉");
      setForm({
        name: "",
        phone: "",
        email: "",
        source: "",
        temperature: "warm",
        statusTag: "",
        initialRemark: "",
        assignedTo: "",
        createdBy: "",
        customFields: "",
      });
    } catch (err: any) {
      setMessage(err.response?.data?.error || "Something went wrong");
    }
  }

  return (
    <div className="p-10 flex justify-center">
      <div className="w-full max-w-2xl bg-white p-8 rounded-xl shadow">
        <h1 className="text-3xl font-bold mb-6">Add New Lead</h1>

        <form className="grid gap-4" onSubmit={handleSubmit}>
          <input
            className="p-3 border rounded"
            placeholder="Name"
            value={form.name}
            onChange={(e) => updateField("name", e.target.value)}
            required
          />

          <input
            className="p-3 border rounded"
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
          />

          <input
            className="p-3 border rounded"
            placeholder="Email"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
          />

          <input
            className="p-3 border rounded"
            placeholder="Source ID (LeadSource)"
            value={form.source}
            onChange={(e) => updateField("source", e.target.value)}
          />

          <select
            className="p-3 border rounded"
            value={form.temperature}
            onChange={(e) => updateField("temperature", e.target.value)}
          >
            <option value="hot">🔥 Hot</option>
            <option value="warm">🌡 Warm</option>
            <option value="cold">❄ Cold</option>
          </select>

          <input
            className="p-3 border rounded"
            placeholder="Status Tag ID"
            value={form.statusTag}
            onChange={(e) => updateField("statusTag", e.target.value)}
          />

          <textarea
            className="p-3 border rounded"
            placeholder="Initial Remark"
            value={form.initialRemark}
            onChange={(e) => updateField("initialRemark", e.target.value)}
          />

          <input
            className="p-3 border rounded"
            placeholder="AssignedTo User ID"
            value={form.assignedTo}
            onChange={(e) => updateField("assignedTo", e.target.value)}
          />

          <input
            className="p-3 border rounded"
            placeholder="CreatedBy User ID"
            value={form.createdBy}
            onChange={(e) => updateField("createdBy", e.target.value)}
          />

          <textarea
            className="p-3 border rounded"
            placeholder="Custom Fields (JSON)"
            value={form.customFields}
            onChange={(e) => updateField("customFields", e.target.value)}
          />

          <button className="p-4 bg-blue-600 text-white rounded hover:bg-blue-700">
            Create Lead
          </button>
        </form>

        {message && (
          <p className="mt-4 text-green-600 font-semibold">{message}</p>
        )}
      </div>
    </div>
  );
}
