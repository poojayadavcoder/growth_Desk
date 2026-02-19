export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">{children}</div>;
}