import React, { useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";

const LogsView = ({ orders }) => {
    const bottomRef = useRef(null);

    // Auto-scroll to bottom when new logs arrive
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [orders]);

    return (
        <Card className="h-[calc(100vh-200px)] flex flex-col">
            <CardHeader>
                <CardTitle>Live Logs</CardTitle>
                <CardDescription>
                    Real-time stream of all incoming Kafka events
                </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 overflow-auto">
                <div className="relative w-full overflow-auto max-h-[600px]">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[180px]">Timestamp</TableHead>
                                <TableHead>Partition</TableHead>
                                <TableHead>Code</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Total Price</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {orders.map((order, i) => (
                                <TableRow key={i} className="font-mono text-xs">
                                    <TableCell>{new Date(order.timestamp).toLocaleTimeString()}</TableCell>
                                    <TableCell>{order.partition}</TableCell>
                                    <TableCell>{order.code}</TableCell>
                                    <TableCell>
                                        <span className={`px-2 py-1 rounded-full text-[10px] font-semibold
                      ${order.order_status === 'DELIVERED' ? 'bg-green-100 text-green-800' :
                                                order.order_status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                                                    'bg-blue-100 text-blue-800'}`}>
                                            {order.order_status}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right">${Number(order.total_price).toFixed(2)}</TableCell>
                                </TableRow>
                            ))}
                            <tr ref={bottomRef} />
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
};

export default LogsView;
