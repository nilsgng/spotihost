import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  type TooltipContentProps,
} from "recharts";
import type { Bucket } from "../../types/charts";
import styles from "./chart.module.scss";

interface LineDiagramProps {
  data: Bucket[];
  color?: string;
  valueFormatter?: (value: number | null) => string;
  domain?: [number | "auto", number | ((dataMax: number) => number) | "auto"];
  tickFormatter?: (value: number | null) => string;
}

const defaultFormatter = (val: number | null) =>
  val !== null ? `${val} min` : "No data";

export const LineDiagram: React.FC<LineDiagramProps> = ({
  data,
  color = "var(--primary-green)",
  valueFormatter = defaultFormatter,
  domain,
  tickFormatter,
}) => {
  const chartData = data.map((bucket) => ({
    ...bucket,
    displayValue: bucket.value,
  }));

  const renderTooltip = ({ active, payload }: TooltipContentProps) => {
    if (active && payload && payload.length) {
      const bucket: Bucket = payload[0].payload;
      return (
        <div className={styles.chartTooltip}>
          <div className={styles.chartTooltipHeader}>{bucket.label}</div>
          <div className={styles.chartTooltipValue} style={{ color: color }}>
            {valueFormatter(bucket.value)}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className={styles.chartContainer}>
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        minHeight={0}
        initialDimension={{ width: 1, height: 1 }}
      >
        <LineChart
          data={chartData}
          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
        >
          <CartesianGrid
            stroke="var(--chart-grid)"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            stroke="var(--chart-axis)"
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            axisLine={{ stroke: "var(--rule-strong)" }}
            tickLine={false}
          />
          <YAxis
            stroke="var(--chart-axis)"
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={
              tickFormatter
                ? (val) => tickFormatter(val as number | null)
                : (val) => (val !== null ? `${val}` : "")
            }
            domain={
              domain || [
                0,
                (dataMax: number) => Math.max(5, Math.ceil(dataMax * 1.15)),
              ]
            }
          />
          <Tooltip
            content={renderTooltip}
            cursor={{
              stroke: "var(--cursor-line)",
              strokeWidth: 1,
              strokeDasharray: "4 4",
            }}
          />
          <Line
            type="monotone"
            dataKey="displayValue"
            stroke={color}
            strokeWidth={2}
            dot={chartData.length <= 31 ? { r: 2.5, fill: color, strokeWidth: 0 } : false}
            activeDot={{
              r: 4.5,
              fill: color,
              stroke: "var(--dark-background)",
              strokeWidth: 2,
            }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
