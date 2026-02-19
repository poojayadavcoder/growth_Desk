// "use client";
// import {SessionProvider} from "next-auth/react"
// import UserButton from "@/components/user-button";





// const Home = () => {
//   return (
//     <div>
//       <SessionProvider>
//         <UserButton />
//       </SessionProvider>
//     </div>
//   );
// };

// export default Home;


// "use client";

// import { useState } from "react";

// interface User {
//   id: string;
//   name: string;
//   email: string;
// }

// export default function SalesDashboard() {
//   const [users, setUsers] = useState<User[]>([]);
//   const [singleUser, setSingleUser] = useState<User | null>(null);
//   const [form, setForm] = useState({ name: "", email: "", password: "" });
//   const [loginForm, setLoginForm] = useState({ email: "", password: "" });
//   const [userId, setUserId] = useState("");

//   const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const { name, value } = e.target;
//     setForm((prev) => ({ ...prev, [name]: value }));
//     setLoginForm((prev) => ({ ...prev, [name]: value }));
//   };

//   // Add User
//   const addUser = async () => {
//     try {
//       const res = await fetch("/api/users/add", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify(form),
//       });
//       const data = await res.json();
//       alert(JSON.stringify(data));
//     } catch (err) {
//       console.error(err);
//     }
//   };

//   // Get All Users
//   const getAllUsers = async () => {
//     try {
//       const res = await fetch("/api/users");
//       const data = await res.json();
//       setUsers(data);
//     } catch (err) {
//       console.error(err);
//     }
//   };

//   // Get Single User by ID
//   const getUserById = async () => {
//     try {
//       const res = await fetch(`/api/users/${userId}`);
//       const data = await res.json();
//       setSingleUser(data);
//     } catch (err) {
//       console.error(err);
//     }
//   };

//   // Login sales
//   const login = async () => {
//     try {
//       const res = await fetch("/api/login", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify(loginForm),
//       });
//       const data = await res.json();
//       alert(JSON.stringify(data));
//     } catch (err) {
//       console.error(err);
//     }
//   };

//   return (
//     <main className="p-6 max-w-3xl mx-auto">
//       <h1 className="text-3xl font-bold mb-6">Sales Person Dashboard</h1>

//       {/* Add User */}
//       <section className="mb-6 p-4 border rounded shadow">
//         <h2 className="text-xl font-semibold mb-2">Add User</h2>
//         <input
//           type="text"
//           name="name"
//           placeholder="Name"
//           value={form.name}
//           onChange={handleChange}
//           className="border p-2 mr-2 mb-2 rounded"
//         />
//         <input
//           type="email"
//           name="email"
//           placeholder="Email"
//           value={form.email}
//           onChange={handleChange}
//           className="border p-2 mr-2 mb-2 rounded"
//         />
//         <input
//           type="password"
//           name="password"
//           placeholder="Password"
//           value={form.password}
//           onChange={handleChange}
//           className="border p-2 mr-2 mb-2 rounded"
//         />
//         <button
//           onClick={addUser}
//           className="bg-blue-500 text-white px-4 py-2 rounded"
//         >
//           Add User
//         </button>
//       </section>

//       {/* Get All Users */}
//       <section className="mb-6 p-4 border rounded shadow">
//         <h2 className="text-xl font-semibold mb-2">All Users</h2>
//         <button
//           onClick={getAllUsers}
//           className="bg-green-500 text-white px-4 py-2 rounded mb-2"
//         >
//           Fetch Users
//         </button>
//         <ul>
//           {users.map((user) => (
//             <li key={user.id}>
//               {user.name} - {user.email}
//             </li>
//           ))}
//         </ul>
//       </section>

//       {/* Get User by ID */}
//       <section className="mb-6 p-4 border rounded shadow">
//         <h2 className="text-xl font-semibold mb-2">Get User by ID</h2>
//         <input
//           type="text"
//           placeholder="Enter User ID"
//           value={userId}
//           onChange={(e) => setUserId(e.target.value)}
//           className="border p-2 mr-2 rounded"
//         />
//         <button
//           onClick={getUserById}
//           className="bg-yellow-500 text-white px-4 py-2 rounded"
//         >
//           Get User
//         </button>
//         {singleUser && (
//           <p className="mt-2">
//             {singleUser.name} - {singleUser.email}
//           </p>
//         )}
//       </section>

//       {/* Login */}
//       <section className="mb-6 p-4 border rounded shadow">
//         <h2 className="text-xl font-semibold mb-2">Login</h2>
//         <input
//           type="email"
//           name="email"
//           placeholder="Email"
//           value={loginForm.email}
//           onChange={handleChange}
//           className="border p-2 mr-2 mb-2 rounded"
//         />
//         <input
//           type="password"
//           name="password"
//           placeholder="Password"
//           value={loginForm.password}
//           onChange={handleChange}
//           className="border p-2 mr-2 mb-2 rounded"
//         />
//         <button
//           onClick={login}
//           className="bg-red-500 text-white px-4 py-2 rounded"
//         >
//           Login
//         </button>
//       </section>
//     </main>
//   );
// }

import { redirect } from "next/navigation";
// import AdminLoginPage from "./login/page";

export default function Home() {
  redirect("/admin/login");
}

