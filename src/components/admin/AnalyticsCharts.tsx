"use client";

import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const teal = "#20B2AA";

export function RevenueTrendChart({ data }: { data: { date: string; revenue: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#222" />
        <XAxis dataKey="date" stroke="#666" fontSize={11} interval={4} />
        <YAxis stroke="#666" fontSize={11} />
        <Tooltip contentStyle={{ background: "#0A0A0A", border: "1px solid #20B2AA33" }} />
        <Line type="monotone" dataKey="revenue" stroke={teal} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function PopularServicesChart({ data }: { data: { name: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical" margin={{ left: 24 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#222" />
        <XAxis type="number" stroke="#666" fontSize={11} />
        <YAxis type="category" dataKey="name" stroke="#666" fontSize={11} width={120} />
        <Tooltip contentStyle={{ background: "#0A0A0A", border: "1px solid #20B2AA33" }} />
        <Bar dataKey="count" fill={teal} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function PeakHoursChart({ data }: { data: { hour: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#222" />
        <XAxis dataKey="hour" stroke="#666" fontSize={11} />
        <YAxis stroke="#666" fontSize={11} />
        <Tooltip contentStyle={{ background: "#0A0A0A", border: "1px solid #20B2AA33" }} />
        <Bar dataKey="count" fill={teal} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
