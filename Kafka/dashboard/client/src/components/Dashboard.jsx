import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, LabelList } from 'recharts';
import { DollarSign, ShoppingBag, Activity, TrendingUp, TrendingDown } from 'lucide-react';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import LogsView from './LogsView';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"

import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

const Dashboard = ({ orders, stats, onReset }) => {
    // Prepare data for chart (last 20 orders)
    const chartData = orders.slice(-20).map(order => ({
        time: new Date(order.timestamp).toLocaleTimeString(),
        price: parseFloat(order.total_price)
    }));

    const pieData = Object.entries(stats.orderStatusCounts || {}).map(([name, value], index) => ({
        status: name,
        visitors: value,
        fill: `var(--chart-${(index % 5) + 1})`,
    }));

    const chartConfig = {
        visitors: { label: "Orders" },
        ...Object.fromEntries(pieData.map((item) => [
            item.status,
            { label: item.status, color: item.fill }
        ]))
    };

    const trend = useMemo(() => {
        if (orders.length < 2) return { percentage: 0, direction: 'up', timeLabel: 'waiting for data' };

        const sortedOrders = [...orders].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        const newest = new Date(sortedOrders[sortedOrders.length - 1].timestamp);
        const oldest = new Date(sortedOrders[0].timestamp);
        const timeSpan = newest - oldest;

        if (timeSpan === 0) return { percentage: 0, direction: 'up', timeLabel: 'just started' };

        const midPoint = new Date(oldest.getTime() + timeSpan / 2);

        const firstHalf = sortedOrders.filter(o => new Date(o.timestamp) < midPoint).length;
        const secondHalf = sortedOrders.filter(o => new Date(o.timestamp) >= midPoint).length;

        const percentage = firstHalf === 0 ? 100 : ((secondHalf - firstHalf) / firstHalf) * 100;

        // Format time label
        let timeLabel = '';
        const seconds = Math.floor(timeSpan / 1000);
        if (seconds < 60) timeLabel = `last ${seconds} seconds`;
        else {
            const minutes = Math.floor(seconds / 60);
            timeLabel = `last ${minutes} minute${minutes > 1 ? 's' : ''}`;
        }

        return {
            percentage: Math.abs(percentage).toFixed(1),
            direction: percentage >= 0 ? 'up' : 'down',
            timeLabel
        };
    }, [orders]);

    return (
        <div className="p-8 space-y-8 bg-slate-50 min-h-screen">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Dashboard statistics group</h2>
                <Tooltip delayDuration={100}>
                    <TooltipTrigger>
                        <Button onClick={onReset} variant="outline" size="sm">
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Reload Data
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="left">
                        <p>Resets kafka's consumer offset</p>
                    </TooltipContent>
                </Tooltip>
            </div>

            <Tabs defaultValue="overview" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="logs">Live Logs</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                    {/* KPI Cards */}
                    <div className="grid gap-4 md:grid-cols-3">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                                <DollarSign className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">${stats.totalRevenue.toFixed(2)}</div>
                                <p className="text-xs text-muted-foreground">
                                    Real-time updates
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                                <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{stats.totalOrders}</div>
                                <p className="text-xs text-muted-foreground">
                                    Processed events
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Active Status</CardTitle>
                                <Activity className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold flex items-center gap-2">
                                    Live
                                    <span className="relative flex h-3 w-3">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Connected to Kafka
                                </p>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                        {/* Chart */}
                        <Card className="col-span-4">
                            <CardHeader>
                                <CardTitle>Revenue Overview</CardTitle>
                                <CardDescription>
                                    Real-time transaction value stream
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="pl-2">
                                <div className="h-[350px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={chartData}>
                                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                            <XAxis
                                                dataKey="time"
                                                stroke="#888888"
                                                fontSize={12}
                                                tickLine={false}
                                                axisLine={false}
                                            />
                                            <YAxis
                                                stroke="#888888"
                                                fontSize={12}
                                                tickLine={false}
                                                axisLine={false}
                                                tickFormatter={(value) => `$${value.toFixed(2)}`}
                                            />
                                            <RechartsTooltip
                                                contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid #e2e8f0' }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="price"
                                                stroke="#2563eb"
                                                strokeWidth={2}
                                                dot={false}
                                                activeDot={{ r: 4 }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Pie Chart */}
                        <Card className="col-span-3 flex flex-col">
                            <CardHeader className="items-center pb-0">
                                <CardTitle>Order Status Distribution</CardTitle>
                                <CardDescription>Breakdown of orders by status</CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 pb-0">
                                <ChartContainer
                                    config={chartConfig}
                                    className="[&_.recharts-text]:fill-background mx-auto aspect-square max-h-[250px]"
                                >
                                    <PieChart>
                                        <ChartTooltip
                                            content={<ChartTooltipContent nameKey="visitors" hideLabel />}
                                        />
                                        <Pie data={pieData} dataKey="visitors">
                                            <LabelList
                                                dataKey="status"
                                                className="fill-background"
                                                stroke="none"
                                                fontSize={12}
                                                formatter={(value) =>
                                                    chartConfig[value]?.label
                                                }
                                            />
                                        </Pie>
                                    </PieChart>
                                </ChartContainer>
                            </CardContent>
                            <CardFooter className="flex-col gap-2 text-sm">
                                <div className="flex items-center gap-2 leading-none font-medium">
                                    Trending {trend.direction} by {trend.percentage}% {trend.timeLabel}
                                    {trend.direction === 'up' ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                                </div>
                                <div className="text-muted-foreground leading-none">
                                    Showing total orders for the {trend.timeLabel}
                                </div>
                            </CardFooter>
                        </Card>

                        {/* Recent Orders */}
                        <Card className="col-span-7">
                            <CardHeader>
                                <CardTitle>Recent Orders</CardTitle>
                                <CardDescription>
                                    Latest {orders.length > 10 ? 10 : orders.length} transactions
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Code</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {orders.slice(-10).reverse().map((order, i) => (
                                            <TableRow key={i}>
                                                <TableCell className="font-medium">{order.code}</TableCell>
                                                <TableCell>{order.order_status}</TableCell>
                                                <TableCell className="text-right">${Number(order.total_price).toFixed(2)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="logs">
                    <LogsView orders={orders} />
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default Dashboard;
