"use client";

import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { WeeklyCompletion } from "@/features/dashboard/metrics";
import { formatCalendarDate } from "@/lib/dates";

// Client Component: Recharts measures the DOM and handles hover.
// It receives plain, already-computed data — no business logic here.

const chartConfig = {
  completed: { label: "Completed", color: "var(--chart-series)" },
} satisfies ChartConfig;

function weekLabel(week: WeeklyCompletion) {
  return week.isCurrentWeek ? "This week" : formatCalendarDate(week.weekStart);
}

export function WeeklyCompletionsChart({ data }: { data: WeeklyCompletion[] }) {
  const rows = data.map((week) => ({ ...week, label: weekLabel(week) }));

  return (
    <>
      <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full" aria-hidden>
        {/* No keyboard layer: the chart is hidden from assistive tech, so it
            mustn't take focus either; the table below is the accessible view. */}
        <BarChart data={rows} margin={{ top: 8, right: 4, left: -16, bottom: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval="preserveStartEnd"
          />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
          <ChartTooltip
            cursor={{ fill: "var(--muted)" }}
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => {
                  const week = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!week) return null;
                  return week.isCurrentWeek
                    ? "This week (so far)"
                    : `Week of ${formatCalendarDate(week.weekStart)}`;
                }}
              />
            }
          />
          {/* No grow-in animation: in a tool opened many times a day it only
              delays the numbers (and left the chart looking empty on load). */}
          <Bar dataKey="completed" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
            {rows.map((week) => (
              <Cell
                key={week.weekStart}
                // The current week is incomplete: a lighter step of the same hue.
                fill={week.isCurrentWeek ? "var(--chart-series-partial)" : "var(--chart-series)"}
              />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>

      {/* Table view: the same numbers for screen readers (the chart is aria-hidden). */}
      <table className="sr-only">
        <caption>Tasks completed per week</caption>
        <thead>
          <tr>
            <th scope="col">Week starting</th>
            <th scope="col">Tasks completed</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((week) => (
            <tr key={week.weekStart}>
              <th scope="row">
                {week.isCurrentWeek ? "This week (so far)" : formatCalendarDate(week.weekStart)}
              </th>
              <td>{week.completed}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
